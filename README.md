# 文学如何计算 · 网站

郑陈锐《文学如何计算》讲座的网页版,共三块:

| 入口 | 路径 | 说明 |
| --- | --- | --- |
| 博客版(主页) | `index.html` | 11 章节长文,带插图与案例 |
| 演讲版 | `slides.html` | 16:9 全屏,18 张原 PPT 大图 + 鼠标批注 + 键盘控制 |
| 文体秩序 | `ti-zhi-zhi-xu/visualize.html` | 第 10 页配套的交互式可视化(Plotly) |

## 文件结构

```
literature-computation-web/
├── index.html                # 博客主页
├── slides.html               # 演讲版
├── app.js                    # 演讲版交互 + 画笔批注
├── blog.js                   # 博客版目录高亮
├── style.css                 # 共用样式
├── blog.css                  # 博客版样式
├── slides-meta.js            # 18 张 slide 元数据
├── images/
│   └── ppt/                  # 18 张高清 PPT 图(200 DPI)
└── ti-zhi-zhi-xu/
    ├── visualize.html        # 配套交互式可视化
    └── viz_data.json         # 可视化数据
```

## 本地预览

任何静态服务器即可:

```bash
cd literature-computation-web
python3 -m http.server 8765
# 浏览器打开 http://localhost:8765/
```

或:

```bash
npx serve .
```

## 演讲版快捷键

| 键 | 功能 |
| --- | --- |
| `←` `→` / `空格` | 翻页 |
| `Home` / `End` | 首页 / 末页 |
| `1` ~ `9` / `10` ~ `18` | 跳到指定页 |
| `B` | 鼠标批注模式(演讲时随手画线) |
| `C` | 清除本页批注 |
| `Z` | 撤销上一笔 |
| `W` | 跳到 文体秩序 子分支 |
| `A` | 自动播放(每 5 秒) |
| `F` | 全屏 |
| `Esc` | 退出演讲 |

## 批注调色板

演讲时按 `B` 进入批注,右侧弹出工具栏:
- 颜色:红 / 黄 / 白 / 深蓝
- 粗细:细(2px) / 中(4px) / 粗(8px)
- 撤销 / 清空

批注仅在当页保留,翻页即清空,不写入存储。

---

# GitHub Pages 发布指引

## 一、最快方式(网页操作,5 分钟)

1. 登录 GitHub,点 **+** → **New repository**
2. 仓库名:`literature-computation-web`(或任意)
3. 选 **Public**(Pages 必须 Public)
4. **不要**勾选 "Add a README"(我们自己写好了)
5. 点 **Create repository**

6. 在本机进入 `literature-computation-web/` 目录:

   ```bash
   cd literature-computation-web
   git init
   git add .
   git commit -m "init: 文学如何计算讲座网页版"
   git branch -M main
   git remote add origin https://github.com/你的用户名/literature-computation-web.git
   git push -u origin main
   ```

7. 回到 GitHub 仓库页面 → **Settings** → 左侧 **Pages**
8. **Source** 选 `Deploy from a branch`,Branch 选 `main` / `(root)`
9. 点 **Save**。等 1-2 分钟,顶部会出现:
   `Your site is live at https://你的用户名.github.io/literature-computation-web/`

## 二、自定义域名(可选)

1. 在仓库根目录建一个 `CNAME` 文件,内容写你的域名(例如 `lit.yourname.com`)
2. 在你的 DNS 服务商添加 CNAME 记录指向 `你的用户名.github.io.`
3. 在 GitHub Pages 设置里勾选 **Enforce HTTPS**

## 三、之后如何更新

```bash
cd literature-computation-web
# 改了文件后
git add .
git commit -m "update: 改了啥"
git push
```

GitHub Pages 会在 1-2 分钟内自动重新部署。

## 四、注意事项

- `images/ppt/*.jpg` 一共约 4.2 MB,仓库总大小约 4.6 MB,完全在 GitHub 限制内
- `ti-zhi-zhi-xu/visualize.html` 用了 jsDelivr 上的 `plotly.js`,需要外网
- `index.html` / `slides.html` 用了 jsDelivr 上的 `lxgw-wenkai-webfont` 字体,需要外网
- 如需离线版本,把字体和 plotly 下载到本地 `./vendor/` 目录,然后改 `<link>` 路径
