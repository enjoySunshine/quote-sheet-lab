# quote-sheet-lab

单页几何报价单。页面按顺序展示五行：原点外壳、16 段球、平面矩形、外壳与矩形合并行，以及可在原点和横坐标 +10 之间切换的最后一行外壳。

所有面积、体积、端点和球体质心均由仓库内的 `@jscad/modeling` 实时量取；页面不会把客户核对的数字写成静态占位值。

## 打开页面

直接用浏览器打开 `index.html` 即可。也可以在仓库根目录启动静态服务器：

```sh
python3 -m http.server 8123
```

然后访问 <http://127.0.0.1:8123/index.html>。

## 重新构建与核对

```sh
npm run build:quote
npm run verify:quote
```

- `web/quote-model.js`：创建五个模型/合计测量，并格式化几何内核返回的数字。
- `web/quote-sheet.js`：渲染报价表，处理“挪开”和“点回原点”按钮；点击时只更新第五行。
- `assets/quote-sheet.bundle.js`：浏览器使用的打包产物。
- `scripts/verify-quote.js`：逐项断言题目要求的精确数字和移动后的端点。
- `scripts/verify-browser.js`：可选的 Playwright/Chromium 端到端核对脚本。
