# 照片投放目录

把你的原始照片全部放进 `photos/originals/`。

可以混放：
- HEIC / HEIF
- JPG / JPEG
- PNG
- WebP

不需要按日期分文件夹，不需要手工转换，也不需要在 Vue 里 import。

运行：

```bash
npm run dev
```

或：

```bash
npm run photos:sync
```

程序会自动扫描、识别日期、生成浏览器版本和索引。
