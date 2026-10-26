# Couple Memory Gallery v2

Vue 3 + TypeScript + Vite 7.x 的本地情侣照片相册。

这一版重点解决两个问题：

1. **大量照片时的性能问题**：按“日期块”做视口虚拟化，远离视口的照片 DOM 会被卸载；照片本身只加载缩略图，详情页再加载高清图。
2. **大量 HEIC / JPG 混合导入**：不需要分类、不需要手动转换、不需要在 Vue 里一张张 import。

---

## 你以后怎么新增照片

### 只做一件事

把照片全部复制到：

```text
photos/originals/
```

例如：

```text
photos/originals/
├─ IMG20230821102916.heic
├─ IMG20230825161330.heic
├─ IMG20240107125502.heic
├─ IMG20240107135542.jpg
├─ IMG20240324171950.heic
├─ 微信图片_001.jpg
└─ ...
```

**HEIC、HEIF、JPG、JPEG、PNG、WebP 可以全部混在一起。**

你不需要：

- 不需要把 HEIC 挑出来
- 不需要转 JPG
- 不需要按年份分目录
- 不需要按月份分目录
- 不需要按日期分目录
- 不需要写 `import photo01 from '...'`
- 不需要手动把图片登记到数组

`photos/originals` 也支持子目录，所以从手机导出来本来就带目录的话，整批拖进去也可以。

---

## 启动开发环境

第一次：

```bash
npm install
npm run dev
```

`npm run dev` 启动前会自动扫描照片库。

而且开发服务器运行期间，如果你继续把照片复制到 `photos/originals/`，脚本会监听变化并重新生成照片索引，Vite 会自动刷新。

也可以只手工执行照片同步：

```bash
npm run photos:sync
```

---

## HEIC 怎么处理

你不用管。

照片处理脚本：

```text
scripts/photo-pipeline.mjs
```

会自动：

```text
photos/originals/原始照片
        ↓
检测 HEIC / JPG / PNG / WebP
        ↓
读取拍摄日期
        ↓
生成轻量缩略图 + 高清详情图
        ↓
public/photos/generated/
        ↓
生成 Vue 使用的照片索引
        ↓
src/generated/photo-manifest.ts
```

HEIC 原片始终保留在 `photos/originals/`，不会被覆盖。

---

## 日期怎么自动识别

按这个优先级：

### 1. 照片 EXIF 拍摄时间

正常手机原图一般都有。

### 2. 文件名中的日期

支持例如：

```text
IMG20240107135058.heic
IMG_20231214_215312.jpg
2024-01-07_xxx.jpg
```

会自动识别成：

```text
2024-01-07
```

### 3. 文件修改时间

当前两种方式都读不到时才兜底。

如果某一张日期确实识别错了，可以在 `src/data/memory-notes.ts` 中单独覆盖：

```ts
'IMG_0001.HEIC': {
  date: '2025-05-20',
}
```

---

## 怎么给日期加一段故事

编辑：

```text
src/data/memory-notes.ts
```

例如：

```ts
export const dayNotes = {
  '2026-08-22': {
    title: '一起出去玩的一天',
    description: '本来只准备吃个饭，最后在外面逛了一整个下午。',
  },
}
```

不写也没关系，照片仍然自动展示。

---

## 怎么给某张照片加 title

同样编辑：

```text
src/data/memory-notes.ts
```

直接使用原始文件名作为 key：

```ts
export const photoNotes = {
  'IMG20240107135058.heic': {
    title: '她在认真看菜单',
    note: '当时觉得这个表情特别可爱。',
  },
}
```

注意：**这里仍然不用 import 图片。**

照片文件是否是 `.heic` 与页面最终显示什么格式没有关系。

如果有两个同名文件，可以写相对于 `photos/originals` 的路径：

```ts
'旧手机/IMG_0001.HEIC': {
  title: '以前的照片',
}
```

---

## 虚拟化加载

这一版不是把所有照片一直挂在 DOM 中。

`VirtualMemoryDay.vue` 会使用 `IntersectionObserver`：

- 当前视口附近的日期：真正渲染照片
- 离当前视口很远的日期：卸载照片 DOM，只保留等高占位
- 提前约 1.5 屏开始渲染，快速滚动时减少空白
- 渲染后自动测量真实高度，减少滚动条跳动

除此之外：

- 总览只使用 WebP 缩略图
- `<img loading="lazy">`
- `<img decoding="async">`
- 详情页才请求高清 JPEG
- 打开详情后会预加载上一张、下一张高清图

所以图库从几十张扩大到几百、上千张时，不会一次性解码全部原图。

---

## 打包

```bash
npm run build
```

流程为：

```text
自动同步照片
↓
Vite build
↓
dist/
```

最终：

```text
dist/
└─ index.html
```

JS、CSS、缩略图和详情图都会内联到 `index.html`。打包产物里不会再保留 `photos/originals` 原片，也不会保留 `public/photos/generated` 下的独立图片文件；照片会以 `data:image/...;base64,...` 的形式写进 HTML。

因此你只需要复制：

```text
dist/index.html
```

即可运行，不需要后端服务。

---

## 关键目录

```text
couple-memory-gallery/
│
├─ photos/
│  ├─ originals/                  ← 你只管往这里扔原始照片
│  └─ .cache/                     ← 自动缓存，不用管
│
├─ public/
│  └─ photos/generated/           ← 自动生成，不用管
│
├─ scripts/
│  ├─ photo-pipeline.mjs          ← HEIC/图片自动处理
│  ├─ process-photos.mjs
│  └─ dev.mjs                     ← 开发模式照片监听
│
├─ src/
│  ├─ generated/
│  │  └─ photo-manifest.ts        ← 自动生成，不要手改
│  │
│  ├─ data/
│  │  ├─ memories.ts              ← 根据自动索引组装页面数据
│  │  └─ memory-notes.ts          ← 你填写 title / description 的地方
│  │
│  └─ components/
│     └─ VirtualMemoryDay.vue     ← 日期级虚拟化
│
└─ vite.config.ts
```

一句话记住：

> **图片全扔 `photos/originals`，文字改 `src/data/memory-notes.ts`。其他目录都不用管。**
