# 小木的代码笔记

一个纯静态的 C++ 与 Python 技术博客，零构建、零依赖、零外部 CDN。推到 GitHub 就能上线。

## 里面有什么

```
cpp-python-blog/
├── index.html                  首页：介绍 + 文章列表 + 搜索筛选
├── about.html                  关于页
├── write.html                  写文章：Markdown 编辑 + 实时预览 + 一键发布
├── posts/
│   ├── cpp-raii.html           RAII 不是「自动释放」
│   ├── cpp-move.html           std::move 什么都没移动
│   ├── cpp-memory-model.html   两个线程加同一个变量
│   ├── py-typing.html          类型标注与 dataclass
│   ├── py-gil.html             GIL、线程、asyncio
│   ├── py-perf.html            Python 性能调优
│   └── cpp-pybind11.html       pybind11 跨语言加速
├── assets/
│   ├── style.css               全站样式（含深色主题）
│   └── app.js                  主题切换 / 语法高亮 / 复制 / 进度条 / 筛选
├── .nojekyll                   关掉 Jekyll 处理
└── .github/workflows/pages.yml 推 main 自动部署
```

## 上线三步

```bash
cd cpp-python-blog
git init
git add -A
git commit -m "init: cpp & python notes"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

然后到仓库 **Settings → Pages → Source** 选 **GitHub Actions**。等 workflow 跑完，访问：

```
https://<你的用户名>.github.io/<仓库名>/
```

仓库名如果直接叫 `<你的用户名>.github.io`，地址就是根域名。

> 也可以用 **Deploy from a branch → main → / (root)**，效果一样，`pages.yml` 留着不冲突。

## 写文章：write.html

站内自带一个发布工具，首页页脚的「写文章」链接就能进去，地址是 `/write.html`。它做三件事：

1. **写**：Markdown（`##` 标题、``` 代码块、`-` 列表、`>` 引用、`|` 表格），顶部有几个按钮可以快速插入代码块骨架
2. **看**：右侧实时预览，用的是和正式文章完全一样的样式和高亮器
3. **发**：三个出口 —— 复制 HTML、下载 `.html` 文件、或者直接提交到 GitHub

自动处理的部分：字数与阅读时长、文件名（`post-YYYYMMDD` 兜底）、`meta description`、首页列表条目、上下篇导航。

### 手动发布（不需要 Token）

点「生成」→「下载 .html」，把文件放进 `posts/`，再把「首页条目」那个 `<li>` 粘到 `index.html` 的 `<ul class="posts">` 里面，push 即可。

### 直接发布（需要博客主登录）

页面底部是「发布」区，没登录时只有一个登录按钮。

1. 点右上角（或发布区里的）「博客主登录」，把 Token 粘进弹窗，点登录
2. 校验通过后发布区展开，仓库已预填 `xiaomu081/xiaomu081.github.io`，分支 `main`
3. 点「提交到仓库」，工具会依次：校验仓库权限 → 检查同名文件 → 提交文章 → 读 `index.html` 插入 `<li>` → 回写
4. 约 1 分钟后 Pages 重建完成，线上可见

**登录是怎么存的**：默认写进 `localStorage`，下次打开自动登录（打开时会静默调一次 `/user` 校验 token 是否还有效，失效就退回未登录并提示）。不想长期保留就把弹窗里「在这台浏览器保持登录」取消勾选，改成 `sessionStorage`，关掉浏览器即退出。登录态只在这台浏览器，不涉及任何后端。

**怎么拿 Token**：GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → 新建，Repository access 只选这一个仓库，Permissions 只勾 **Contents: Read and write**。不要用 classic token 的全部权限。

**安全说明**：Token 只保存在当前浏览器的存储里，只发往 `api.github.com`。前端登录拦不住别人打开这个页面（页面是公开的），但别人填自己的 Token 只能动他自己有权限的仓库，动不了这里——真正的边界是 Token 的权限范围。仍然建议用细粒度 Token，不用时删掉。

### 视频笔记

表单里多了一个「视频」字段，选 mp4 / webm 就行（建议 25MB 内，硬上限 50MB，超了 GitHub 的 Contents 接口放不下）。

1. 选文件后浏览器会自动抓第一帧当封面，并读出时长，表单里能直接预览
2. 生成时文章会多一段 `<video>` 播放器（封面用抓到的帧），首页卡片变成视频封面 + 播放角标 + 时长
3. 发布时先传 `media/<slug>/<文件名>` 和 `media/<slug>/poster.jpg`，再提交文章和首页条目

**为什么限制体积**：Pages 走的是 Git 仓库，视频会永久留在仓库历史里，一段 50MB 的片子重复提交几次仓库就鼓起来了。真要放长视频，建议传到 B 站/YouTube 再用 `<iframe>` 嵌，或者放对象存储，页面里只留外链。

**封面抓不到怎么办**：极少数浏览器编码支持不全（比如没有 H.264 解码的 Chromium），抓帧会失败，这时卡片退回代码片段封面，视频本身照样能播。

**发布失败怎么办**：日志里会写清卡在哪一步。文章已提交但首页更新失败时，`index.html` 会保持原样，手动粘贴列表条目即可，不会出现半坏状态。

## 访客账号 / 评论 / 点赞

顶栏右侧多了一个「登录」按钮，注册后可以评论、点赞。

**现在的实现是本机存储**：账号、评论、点赞都写在浏览器的 `localStorage` 里（键名前缀 `xm-`），所以

- 同一个人在同一台浏览器的所有页面之间是通的，刷新不丢
- 换设备、换浏览器、清缓存就没了
- **不同访客之间看不到彼此的评论**——静态站点没有服务器，这一点绕不过去

密码用 SHA-256 存（有 `crypto.subtle` 时），但这是本地演示，不是真正的账号安全模型。

### 想变成真的多用户

把 `assets/app.js` 里 `K`、`dbGet`、`dbSet` 这几处换成后端即可，代码已按这个结构写。最省事的是 Supabase（免费额度够用）：

1. 建一个 Supabase 项目，拿到 `Project URL` 和 `anon key`
2. 建两张表：

```sql
create table comments (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  user_id uuid references auth.users(id),
  name text not null,
  text text not null,
  created_at timestamptz default now()
);
alter table comments enable row level security;
create policy "read" on comments for select using (true);
create policy "write" on comments for insert with check (auth.uid() = user_id);

create table likes (
  slug text not null,
  user_id uuid references auth.users(id),
  primary key (slug, user_id)
);
alter table likes enable row level security;
create policy "read" on likes for select using (true);
create policy "write" on likes for insert with check (auth.uid() = user_id);
create policy "unwrite" on likes for delete using (auth.uid() = user_id);
```

3. 用 `supabase-js` 的 `signUp` / `signInWithPassword` 替换 `bindAuth()` 里的注册登录，评论、点赞改成对这两张表的读写

前端只放 anon key 是安全的，权限靠上面的 RLS 控制。

## 技术实现

没有框架、没有打包、没有 npm。整个站就两个资源文件：

- **`style.css`** 约 14 KB：CSS 变量做设计令牌，`[data-theme="dark"]` 一套暗色，全部用系统字体（不加载任何 Web Font），所以首屏不会闪字体、也不会因为 CDN 挂了而不可用。
- **`app.js`** 约 9 KB：自己写了个小型的词法高亮器，支持 C++ / Python / Bash。按「注释 → 字符串 → 预处理指令 → 数字 → 关键字 → 类型 → 函数名」的顺序做粘性正则匹配，匹配不上就原样输出一个字符，保证任何代码都不会被解析坏。

其它小功能：阅读进度条、代码一键复制（`navigator.clipboard` 失败时回退到 `execCommand`）、首页实时搜索、标签筛选、跟随系统的深浅主题并本地记忆。

## 加一篇新文章（手写版）

1. 复制 `posts/cpp-raii.html` 改成新文件名（建议 `语言-主题.html`，全小写连字符）
2. 改这几处：`<title>`、`<meta name="description">`、`<h1>`、`.lede`（导语）、`.post-body` 正文、`.pager` 上下篇
3. 在 `index.html` 的 `<ul class="posts">` 顶部加一条：

```html
<li data-tags="cpp">
  <a class="post-item" href="posts/你的文件.html">
    <time datetime="2026-12-10">2026.12.10</time>
    <div>
      <h2>文章标题</h2>
      <p>一两句摘要，会显示在列表里。</p>
      <div class="post-meta">
        <span class="tag tag-cpp">C++</span>
        <span>· 8 分钟</span>
      </div>
    </div>
  </a>
</li>
```

`data-tags` 决定筛选行为，取值可以是 `cpp`、`python`、`mix` 的任意组合（空格分隔）。

### 代码块怎么写

```html
<figure class="code">
  <div class="code-bar"><span>C++</span><button class="copy" type="button">复制</button></div>
  <pre><code class="language-cpp">int main() {
    return 0;
}</code></pre>
</figure>
```

`language-cpp` / `language-python` / `language-bash` 是高亮开关，写成别的会原样显示。

**注意转义**：代码里的 `<` 写 `&lt;`，`>` 写 `&gt;`，`&` 写 `&amp;`。C++ 的 `#include <vector>`、`std::vector<int>`、`->` 全部要转，否则浏览器会把它们当成 HTML 标签吃掉。

> 用 `write.html` 就不用手动转义，工具会自动处理。

## 改配色和站名

打开 `assets/style.css` 顶部的 `:root`，改这几个就够：

```css
--accent:#0b6bcb;   /* 链接色 */
--cpp:#00599c;      /* C++ 标签色 */
--py:#2b7a78;       /* Python 标签色 */
--bg:#fbfaf7;       /* 背景 */
--ink:#15171c;      /* 正文颜色 */
```

暗色在下面的 `[data-theme="dark"]` 里对应改一遍。

站名出现在每页的 `.brand`（`小木` 和 `CODE NOTES`）和页脚，全局替换 `小木` 即可。`write.html` 生成文章时也会把站名写进去，同样在那个文件里搜 `小木`。

## 已做的验证

- 桌面 1280 / 1440、平板 820、手机 500 四个宽度渲染检查过，无横向溢出
- 浅色与深色两套主题都逐页看过，代码高亮在两种主题下各有配色
- `write.html` 用无头浏览器跑通了「填表 → 生成 → 输出」全流程，检查过生成的文章 HTML 结构、转义、表格与列表
- 修掉过一个真实 bug：`pre` 从正文继承了 `line-height:1.85`，会把代码行距撑成两倍，现在 `pre` 单独声明字号和行高

## 还没做的

- 文章页没有生成目录（TOC），长文需要的话可以在 `.post-body` 前加一个固定定位的侧栏，并按 `h2` 自动生成
- 没有 RSS / sitemap，加的话建议用 GitHub Actions 生成，避免手写
- 没有评论系统，这是故意的：静态站加评论要么依赖第三方服务，要么得上后端
- `write.html` 不会自动改上一篇的「下一篇」链接，发布后需要手动补一处（或在下一次写作时顺手改）