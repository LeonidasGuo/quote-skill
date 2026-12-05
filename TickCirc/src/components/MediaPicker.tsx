import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Camera, FileVideo2, ImagePlus, Play, Sparkles, Trash2, Upload, Video } from 'lucide-react'
import {
  createDemoImages,
  createDemoVideo,
  filesToMedia,
  fileToVideo,
  type MediaItem,
  type VideoItem,
} from '../lib/media'

interface MediaPickerProps {
  idPrefix: string
  images: MediaItem[]
  onImagesChange: (items: MediaItem[]) => void
  video?: VideoItem | null
  onVideoChange?: (item: VideoItem | null) => void
  dark?: boolean
  busy?: boolean
  demoCondition?: 'pristine' | 'used'
}

export default function MediaPicker({
  idPrefix,
  images,
  onImagesChange,
  video,
  onVideoChange,
  dark = false,
  busy = false,
  demoCondition = 'pristine',
}: MediaPickerProps) {
  const imageInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const objectUrls = useRef(new Set<string>())
  const [error, setError] = useState('')
  const withVideo = Boolean(onVideoChange)

  useEffect(() => {
    const urls = objectUrls.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [])

  function remember(items: MediaItem[]) {
    items.forEach((item) => {
      if (!item.isDemo && item.url) objectUrls.current.add(item.url)
    })
    return items
  }

  function release(item: MediaItem) {
    if (!item.isDemo && item.url && objectUrls.current.has(item.url)) {
      URL.revokeObjectURL(item.url)
      objectUrls.current.delete(item.url)
    }
  }

  function addImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!files.length) return
    const invalid = files.find((file) => !file.type.startsWith('image/'))
    if (invalid) {
      setError('仅支持图片文件，请重新选择手表实拍图。')
      return
    }
    const remaining = 3 - images.length
    if (remaining <= 0) {
      setError('最多上传 3 张图片，可先删除不需要的图片。')
      return
    }
    const next = remember(filesToMedia(files, remaining))
    onImagesChange([...images, ...next])
    setError(files.length > remaining ? `最多 3 张，已保留本次选择的前 ${remaining} 张。` : '')
  }

  function addVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !onVideoChange) return
    if (!file.type.startsWith('video/')) {
      setError('仅支持视频文件，请重新选择功能测试视频。')
      return
    }
    if (video) release(video)
    const next = fileToVideo(file)
    remember([next])
    onVideoChange(next)
    setError('')
  }

  function loadDemoImages() {
    images.forEach(release)
    onImagesChange(createDemoImages(demoCondition))
    setError('')
  }

  function loadDemoVideo() {
    if (!onVideoChange) return
    if (video) release(video)
    onVideoChange(createDemoVideo())
    setError('')
  }

  return (
    <div className={`media-picker ${dark ? 'is-dark' : ''}`}>
      <div className="media-picker-heading">
        <div>
          <span className="section-kicker">BEHAVIOR INPUT</span>
          <h2>{withVideo ? '拍照 + 10 秒功能测试' : '上传 1—3 张手表实拍图'}</h2>
          <p>{withVideo ? '建议包含正面、瑕疵处，以及点亮屏幕和操作触控的视频。' : '建议包含正面与瑕疵处；也可直接载入已标注演示样本。'}</p>
        </div>
        <span className="media-count">{images.length} / 3 张</span>
      </div>

      <input ref={imageInputRef} className="sr-only" id={`${idPrefix}-images`} type="file" accept="image/*" multiple onChange={addImages} disabled={busy} />
      <input ref={cameraInputRef} className="sr-only" id={`${idPrefix}-camera`} type="file" accept="image/*" capture="environment" onChange={addImages} disabled={busy} />
      <div className="media-actions">
        <button type="button" className="button button-ghost" onClick={() => imageInputRef.current?.click()} disabled={busy || images.length >= 3}>
          <ImagePlus size={18} /> 上传图片
        </button>
        <button type="button" className="button button-ghost" onClick={() => cameraInputRef.current?.click()} disabled={busy || images.length >= 3}>
          <Camera size={18} /> 拍照
        </button>
        <button type="button" className="button button-ghost" onClick={loadDemoImages} disabled={busy}>
          <Sparkles size={17} /> 载入演示图片
        </button>
      </div>

      {images.length ? (
        <div className="media-preview-grid">
          {images.map((item, index) => (
            <figure className="media-preview" key={item.id}>
              <img src={item.url} alt={`手表实拍预览 ${index + 1}：${item.name}`} />
              <figcaption><span>{item.name}</span><small>{item.isDemo ? '已标注样本' : '仅本地预览'}</small></figcaption>
              <button
                type="button"
                className="media-remove"
                aria-label={`删除图片 ${index + 1}`}
                onClick={() => { release(item); onImagesChange(images.filter((image) => image.id !== item.id)); setError('') }}
                disabled={busy}
              ><Trash2 size={17} /></button>
            </figure>
          ))}
        </div>
      ) : (
        <button type="button" className="media-empty" onClick={() => imageInputRef.current?.click()} disabled={busy}>
          <Upload size={25} />
          <strong>还没有实拍图</strong>
          <span>点击选择图片，或载入演示样本开始</span>
        </button>
      )}

      {withVideo && (
        <div className="video-input-block">
          <div className="video-input-heading"><div><Video size={18} /><strong>功能测试视频</strong></div><span>演示取前 10 秒</span></div>
          <input ref={videoInputRef} className="sr-only" id={`${idPrefix}-video`} type="file" accept="video/*" capture="environment" onChange={addVideo} disabled={busy} />
          {video ? (
            <div className="video-preview-card">
              {video.url ? (
                <video src={video.url} controls preload="metadata" aria-label="功能测试视频本地预览" />
              ) : (
                <div className="demo-video-script">
                  <span className="demo-play"><Play size={22} fill="currentColor" /></span>
                  <div><strong>10 秒演示脚本</strong><small>0—3 秒点亮屏幕 · 4—7 秒滑动触控 · 8—10 秒查看心率</small></div>
                </div>
              )}
              <div className="video-file-meta"><FileVideo2 size={16} /><span>{video.name}</span><small>{video.isDemo ? '脚本样本' : '本地文件'}</small></div>
              <div className="video-card-actions">
                <button type="button" className="text-button" onClick={() => videoInputRef.current?.click()} disabled={busy}>重新选择</button>
                <button type="button" className="text-button" onClick={() => { release(video); onVideoChange?.(null) }} disabled={busy}><Trash2 size={15} /> 删除视频</button>
              </div>
            </div>
          ) : (
            <div className="video-empty-actions">
              <button type="button" className="button button-ghost" onClick={() => videoInputRef.current?.click()} disabled={busy}><Video size={18} /> 录制／上传视频</button>
              <button type="button" className="button button-ghost" onClick={loadDemoVideo} disabled={busy}><Sparkles size={17} /> 载入演示脚本</button>
            </div>
          )}
        </div>
      )}

      {error && <p className="media-error" role="alert">{error}</p>}
      <p className="media-privacy">文件只在当前浏览器本地预览，不上传服务器；模拟识别会载入同一组已标注结果，不会分析你的真实图片或视频。</p>
    </div>
  )
}
