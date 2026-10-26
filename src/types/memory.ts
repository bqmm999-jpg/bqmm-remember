export interface MemoryPhoto {
  id: string
  /** 瀑布流使用的轻量缩略图 */
  src: string
  /** 详情页使用的高清图 */
  fullSrc: string
  thumbDataChunk: string
  fullDataChunk: string
  thumbDataKey: string
  fullDataKey: string
  thumbDataBucket: string
  fullDataBucket: string
  /** 原始文件名，例如 IMG20240107135058.heic */
  sourceName: string
  /** 原始照片相对于 photos/originals 的路径 */
  sourceKey: string
  title: string
  /** 详情页可选补充说明，不填也可以 */
  note?: string
  /** 用于瀑布流轻微错落角度，建议 -2 ~ 2 */
  rotate?: number
  width: number
  height: number
}

export interface MemoryDay {
  id: string
  /** YYYY-MM-DD */
  date: string
  /** 当天的一段说明文字，可不填 */
  description?: string
  /** 可选的当日小标题 */
  title?: string
  photos: MemoryPhoto[]
}

export interface GalleryPhoto extends MemoryPhoto {
  date: string
  dayTitle?: string
  dayDescription?: string
}
