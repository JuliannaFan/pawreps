import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import {
  Session,
  measure,
  type Exercise,
  type Source,
  type Hand,
  type Frame,
  type Result,
  type Point,
} from './motionCore'
import { traceStep } from './motionTrace'
export { TARGET, THRESHOLDS } from './motionCore'
export type { Exercise, Source, Hand, Frame, Result } from './motionCore'

type Options = {
  ticket?: { hand: Hand; cue: number }
  exercise: Exercise
  source: Source
  video: HTMLVideoElement
  canvas: HTMLCanvasElement
  file?: File | null
  onFrame: (frame: Frame) => void
  onFinish: (result: Result) => void
  onError: (message: string) => void
}

function draw(
  canvas: HTMLCanvasElement,
  points: Point[],
  demo: boolean,
  exercise: Exercise,
  hand: Hand | null,
) {
  const c = canvas.getContext('2d')!
  if (!c) return
  const w = canvas.width,
    h = canvas.height,
    u = Math.min(w, h)
  c.clearRect(0, 0, w, h)
  const visible = (i: number) => points[i] && (points[i].visibility ?? 1) > 0.45
  const links = [
    [11, 12],
    [11, 13],
    [13, 15],
    [12, 14],
    [14, 16],
    [11, 23],
    [12, 24],
    [23, 24],
    [23, 25],
    [25, 27],
    [24, 26],
    [26, 28],
    [27, 31],
    [28, 32],
  ]
  c.lineCap = 'round'
  c.lineJoin = 'round'
  function line(x: number, y: number, b: number, d: number, width: number, color: string) {
    c.beginPath()
    c.moveTo(x * w, y * h)
    c.lineTo(b * w, d * h)
    c.lineWidth = u * width
    c.strokeStyle = color
    c.stroke()
  }
  function circle(p: Point, r: number, color: string) {
    c.beginPath()
    c.arc(p.x * w, p.y * h, u * r, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  if (demo) {
    // The judge trace uses a square world and a small exercise platform.
    line(0.245, 0.952, 0.755, 0.952, 0.005, '#83EAD660')
    if (exercise === 'raise') {
      line(0.37, 0.68, 0.63, 0.68, 0.019, '#8ABAB8')
      for (const x of [0.405, 0.595]) line(x, 0.68, x, 0.94, 0.016, '#8ABAB8')
    }
    const p = points[0]
    line(p.x, p.y, 0.5, points[11].y, 0.018, '#76E7C9')
    circle(p, 0.055, '#FFF9E6')
  }
  for (const [a, b] of links) {
    if (!visible(a) || !visible(b)) continue
    const p = points[a],
      q = points[b]
    if (!demo) line(p.x, p.y, q.x, q.y, 0.013, '#14333b99')
    line(p.x, p.y, q.x, q.y, demo ? 0.022 : 0.007, '#7DF6CD')
  }
  for (const i of new Set(links.flat())) {
    if (!visible(i)) continue
    const active =
      (i === 15 && hand === 'left') ||
      (i === 16 && hand === 'right') ||
      ((i === 15 || i === 16) && hand === 'both')
    if (active) circle(points[i], 0.046, '#FFCB6544')
    circle(points[i], demo ? 0.017 : 0.009, active ? '#FFCB65' : '#FFF9E6')
  }
}

export function startMotion(o: Options): () => void {
  const { source, exercise, canvas, video } = o
  const demo = source === 'trace' || source === 'replay'
  const camera = source === 'camera'
  const hand: Hand =
    o.ticket?.hand ?? (demo ? 'left' : (['left', 'right', 'both'] as const)[Math.floor(Math.random() * 3)])
  const session = new Session(exercise, source, o.ticket?.cue ?? (demo ? 24 : 18 + Math.random() * 17), hand)
  let stopped = false,
    loop = 0,
    timeout = 0,
    stream: MediaStream | undefined,
    model: PoseLandmarker | undefined,
    blob = ''
  const stop = () => {
    if (stopped) return
    stopped = true
    cancelAnimationFrame(loop)
    clearTimeout(timeout)
    stream?.getTracks().forEach((track) => track.stop())
    video.pause()
    video.srcObject = null
    video.removeAttribute('src')
    if (blob) {
      URL.revokeObjectURL(blob)
      video.load()
    }
    model?.close()
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
  }
  const fail = (message: string) => {
    if (!stopped) {
      stop()
      o.onError(message)
    }
  }
  const send = (frame: Frame, points: Point[], done = false) => {
    if (stopped) return
    draw(canvas, points, demo, exercise, frame.prompt)
    o.onFrame(frame)
    if (done && !stopped) {
      const result = session.finish(frame)
      stop()
      o.onFinish(result)
    }
  }
  video.style.transform = camera ? 'scaleX(-1)' : 'none'
  canvas.style.transform = camera || demo ? 'scaleX(-1)' : 'none'
  if (demo) {
    canvas.width = canvas.height = 840
    let index = 0
    const started = performance.now()
    const play = (now: number) => {
      if (stopped) return
      // Preserve every measurement even if a slow display skips animation frames.
      const elapsed = Math.max(0, (now - started) / 1000)
      const t =
        elapsed < 2.8
          ? (elapsed * 24) / 2.8
          : elapsed < 4.2
            ? 24 + ((elapsed - 2.8) * 4.5) / 1.4
            : 28.5 + ((elapsed - 4.2) * 31.5) / 3.5
      const end = Math.min(1200, Math.floor(t * 20))
      while (index <= end) {
        const { points, frame } = traceStep(session, index++)
        if (index > end) send(frame, points, end === 1200)
      }
      if (!stopped) loop = requestAnimationFrame(play)
    }
    loop = requestAnimationFrame(play)
    return stop
  }

  async function run() {
    if (camera) {
      if (!navigator.mediaDevices?.getUserMedia)
        return fail('Camera unavailable. Use HTTPS or localhost, select a clip, or try the judge trace.')
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        })
      } catch {
        return fail('Camera permission denied or device in use. Select a clip or try the judge trace.')
      }
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      video.srcObject = stream
    } else {
      if (!o.file) return fail('Choose a local video first.')
      blob = URL.createObjectURL(o.file)
      video.src = blob
    }
    video.muted = true
    video.playsInline = true
    timeout = window.setTimeout(
      () => fail('Pose tracking took too long to load. Try the judge trace.'),
      30000,
    )
    try {
      const root = new URL(import.meta.env.BASE_URL, document.baseURI)
      const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
      if (stopped) return
      const wasm = await FilesetResolver.forVisionTasks(new URL('pose/wasm', root).href)
      if (stopped) return
      model = await PoseLandmarker.createFromOptions(wasm, {
        baseOptions: {
          modelAssetPath: new URL('pose/pose_landmarker_lite.task', root).href,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        outputSegmentationMasks: false,
      })
      if (stopped) {
        model.close()
        return
      }
    } catch {
      return fail('Local pose model unavailable. Check your connection or use the judge trace.')
    }
    try {
      await video.play()
    } catch {
      return fail('Video playback failed. Try an MP4 clip or the judge trace.')
    }
    if (stopped) return
    clearTimeout(timeout)
    const started = performance.now()
    let lastTime = -1,
      lastChange = started
    const play = (now: number) => {
      if (stopped || !model) return
      if (now - lastChange > 6000) return fail('Video stalled. Reopen your camera or try a different clip.')
      if (!video.ended && (video.readyState < 2 || lastTime === video.currentTime || now - lastChange < 45)) {
        loop = requestAnimationFrame(play)
        return
      }
      try {
        lastTime = video.currentTime
        lastChange = now
        const t = Math.max(0, Math.min(60, camera ? (now - started) / 1000 : lastTime))
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
        }
        const detected = model.detectForVideo(video, now)
        const points = detected.landmarks[0] ?? []
        const m = measure(exercise, points, canvas.width / canvas.height, detected.worldLandmarks[0])
        send(session.step(t, m), points, t >= 60 || video.ended)
      } catch {
        return fail('Pose tracking stopped. Retry or choose the judge trace.')
      }
      if (!stopped) loop = requestAnimationFrame(play)
    }
    loop = requestAnimationFrame(play)
  }
  void run().catch(() => fail('Could not start local tracking. Try the judge trace.'))
  return stop
}
