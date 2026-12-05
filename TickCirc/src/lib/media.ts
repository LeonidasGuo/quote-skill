export interface MediaItem {
  id: string
  url: string
  name: string
  isDemo?: boolean
}

export interface VideoItem extends MediaItem {
  duration: number
}

function demoWatchSvg(label: string, scratch = false) {
  const scratchPath = scratch ? '<path d="M90 76l22 18m-18-26l22 18" stroke="#f4a261" stroke-width="2.5" stroke-linecap="round"/>' : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 240 180"><rect width="240" height="180" rx="18" fill="#e9e4dc"/><rect x="99" y="7" width="42" height="166" rx="18" fill="#3b3a38"/><circle cx="120" cy="90" r="49" fill="#1d2935" stroke="#a7a39b" stroke-width="6"/><circle cx="120" cy="90" r="39" fill="#101923"/><text x="120" y="87" fill="#f7f4ed" font-size="20" text-anchor="middle" font-family="Arial">10:28</text><text x="120" y="103" fill="#ef6a54" font-size="7" text-anchor="middle" font-family="Arial">HUAWEI GT 5</text>${scratchPath}<rect x="12" y="146" width="86" height="22" rx="11" fill="#ffffff" fill-opacity=".84"/><text x="55" y="161" fill="#55504a" font-size="10" text-anchor="middle" font-family="Arial">${label}</text></svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

export function createDemoImages(condition: 'pristine' | 'used' = 'pristine'): MediaItem[] {
  const used = condition === 'used'
  return [
    { id: `demo-front-${condition}`, url: demoWatchSvg('正面实拍', used), name: '正面实拍 · 演示样本', isDemo: true },
    { id: `demo-detail-${condition}`, url: demoWatchSvg(used ? '轻微划痕特写' : '边框细节', used), name: `${used ? '轻微划痕特写' : '边框细节'} · 演示样本`, isDemo: true },
  ]
}

export function createDemoVideo(): VideoItem {
  return { id: 'demo-video', url: '', name: '10 秒功能测试 · 演示脚本', duration: 10, isDemo: true }
}

export function filesToMedia(files: FileList | File[], limit: number): MediaItem[] {
  return Array.from(files).slice(0, limit).map((file, index) => ({
    id: `${file.name}-${file.lastModified}-${index}`,
    url: URL.createObjectURL(file),
    name: file.name,
  }))
}

export function fileToVideo(file: File): VideoItem {
  return {
    id: `${file.name}-${file.lastModified}`,
    url: URL.createObjectURL(file),
    name: file.name,
    duration: 10,
  }
}
