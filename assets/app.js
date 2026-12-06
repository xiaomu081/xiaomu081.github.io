/* ============================================================
   小木 · 代码笔记
   主题切换 / 语法高亮 / 代码复制 / 阅读进度 / 列表筛选
   无任何外部依赖，约 5KB。
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- 工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---------------- 主题 ---------------- */
  var THEME_KEY = 'xm-theme';

  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var btn = document.getElementById('themeToggle');
    if (btn) {
      btn.setAttribute('aria-label', t === 'dark' ? '切换到浅色模式' : '切换到深色模式');
      btn.setAttribute('title', t === 'dark' ? '切换到浅色模式' : '切换到深色模式');
    }
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    var sys = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    applyTheme(saved || sys);

    var btn = document.getElementById('themeToggle');
    if (btn) {
      btn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme');
        var next = cur === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      });
    }

    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onChange = function (e) {
        var s = null;
        try { s = localStorage.getItem(THEME_KEY); } catch (err) {}
        if (!s) applyTheme(e.matches ? 'dark' : 'light');
      };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /* ---------------- 语法高亮 ---------------- */
  var RULES = {
    cpp: [
      ['com', /\/\/[^\n]*|\/\*[\s\S]*?\*\//],
      ['pp',  /#[ \t]*(?:include|define|undef|pragma|if|ifdef|ifndef|else|elif|endif|error|line)\b[^\n]*/],
      ['str', /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/],
      ['num', /\b(?:0[xX][0-9a-fA-F]+|0[bB][01]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)[uUlLfF]*\b/],
      ['kw',  /\b(?:alignas|alignof|and|asm|auto|bool|break|case|catch|char|char8_t|char16_t|char32_t|class|concept|const|consteval|constexpr|constinit|const_cast|continue|co_await|co_return|co_yield|decltype|default|delete|do|double|dynamic_cast|else|enum|explicit|export|extern|false|float|for|friend|goto|if|inline|int|long|mutable|namespace|new|noexcept|nullptr|operator|override|private|protected|public|register|reinterpret_cast|requires|return|short|signed|sizeof|static|static_assert|static_cast|struct|switch|template|this|throw|true|try|typedef|typeid|typename|union|unsigned|using|virtual|void|volatile|wchar_t|while|final)\b/],
      ['type',/\b(?:std|size_t|ptrdiff_t|int8_t|int16_t|int32_t|int64_t|uint8_t|uint16_t|uint32_t|uint64_t|FILE|DWORD|HANDLE|HMODULE|LPVOID|WPARAM|LPARAM|HWND|BOOL|TCHAR|LPCTSTR)\b/],
      ['fn',  /\b[A-Za-z_]\w*(?=\s*\()/]
    ],
    python: [
      ['com', /#[^\n]*/],
      ['str', /[frbuFRBU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/],
      ['dec', /@[A-Za-z_][\w.]*/],
      ['num', /\b(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?j?)\b/],
      ['kw',  /\b(?:and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield|match|case)\b/],
      ['type',/\b(?:int|float|str|bytes|bool|list|dict|set|tuple|object|Iterable|Iterator|Optional|Union|Any|Callable|Sequence|Mapping|Self|self|cls)\b/],
      ['fn',  /\b[A-Za-z_]\w*(?=\s*\()/]
    ],
    bash: [
      ['com', /#[^\n]*/],
      ['str', /"(?:\\.|[^"\\])*"|'[^']*'/],
      ['kw',  /\b(?:if|then|else|elif|fi|for|in|do|done|while|case|esac|function|export|cd|echo|return)\b/],
      ['num', /\b\d+\b/],
      ['op',  /\$\w+|\$\{[^}]+\}/]
    ],
    text: []
  };

  var ALIAS = { 'c++': 'cpp', 'cxx': 'cpp', 'h': 'cpp', 'hpp': 'cpp', py: 'python', sh: 'bash', shell: 'bash', console: 'bash' };

  function highlight(code, lang) {
    var rules = RULES[ALIAS[lang] || lang] || [];
    if (!rules.length) return esc(code);

    var out = '';
    var i = 0;
    var n = code.length;

    while (i < n) {
      var hit = null;
      var hitRule = null;

      for (var r = 0; r < rules.length; r++) {
        var re = rules[r][1];
        re.lastIndex = i;
        var m = re.exec(code);
        if (m && m.index === i && m[0].length > 0) {
          hit = m[0];
          hitRule = rules[r][0];
          break;
        }
      }

      if (hit) {
        out += '<span class="t-' + hitRule + '">' + esc(hit) + '</span>';
        i += hit.length;
      } else {
        out += esc(code.charAt(i));
        i += 1;
      }
    }
    return out;
  }

  function decorateCodeBlocks() {
    $$('figure.code pre > code').forEach(function (codeEl) {
      var cls = codeEl.className || '';
      var m = cls.match(/language-([\w+#-]+)/);
      var lang = m ? m[1].toLowerCase() : 'text';
      if (codeEl.dataset.hl === '1') return;
      codeEl.innerHTML = highlight(codeEl.textContent, lang);
      codeEl.dataset.hl = '1';
    });
  }

  /* ---------------- 复制按钮 ---------------- */
  function initCopy() {
    $$('.copy').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var fig = btn.closest('figure.code');
        if (!fig) return;
        var codeEl = fig.querySelector('pre > code');
        if (!codeEl) return;
        var text = codeEl.textContent;

        function done(ok) {
          var old = '复制';
          btn.textContent = ok ? '已复制' : '复制失败';
          btn.classList.toggle('done', ok);
          setTimeout(function () {
            btn.textContent = old;
            btn.classList.remove('done');
          }, 1600);
        }

        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(function () { done(true); }).catch(function () { fallback(); });
        } else {
          fallback();
        }

        function fallback() {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;top:-9999px;opacity:0';
          document.body.appendChild(ta);
          ta.select();
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
          document.body.removeChild(ta);
          done(ok);
        }
      });
    });
  }

  /* ---------------- 滚动：顶栏分隔线 + 阅读进度 ---------------- */
  function initScroll() {
    var header = $('.site-header');
    var bar = $('.progress');
    var article = $('.post-body');

    function onScroll() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (header) header.classList.toggle('stuck', y > 6);

      if (bar && article) {
        var rect = article.getBoundingClientRect();
        var total = article.offsetHeight - window.innerHeight + 200;
        var done = Math.min(1, Math.max(0, (-rect.top + 160) / (total || 1)));
        bar.style.width = (done * 100).toFixed(2) + '%';
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* ---------------- 首页筛选 ---------------- */
  function initFilter() {
    var input = $('#search');
    var chips = $$('.chip');
    var items = $$('.posts li');
    var empty = $('.empty');
    if (!items.length) return;

    var state = { q: '', tag: 'all' };

    function apply() {
      var q = state.q.trim().toLowerCase();
      var shown = 0;

      items.forEach(function (li) {
        var tags = (li.dataset.tags || '').split(/\s+/);
        var okTag = state.tag === 'all' || tags.indexOf(state.tag) !== -1;
        var okQ = !q || (li.textContent || '').toLowerCase().indexOf(q) !== -1;
        var show = okTag && okQ;
        li.hidden = !show;
        if (show) shown++;
      });

      if (empty) empty.style.display = shown ? 'none' : 'block';
    }

    if (input) {
      input.addEventListener('input', function () {
        state.q = input.value;
        apply();
      });
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.tag = chip.dataset.tag || 'all';
        chips.forEach(function (c) {
          c.setAttribute('aria-pressed', String(c === chip));
        });
        apply();
      });
    });
  }


  /* ---------------- 笔记详情：点赞 / 收藏 / 关注 ---------------- */
  function initNoteActions() {
    var bar = document.querySelector('.action-bar');
    if (!bar) return;

    var slug = (location.pathname.split('/').pop() || 'note').replace(/\.html$/, '');
    var KEY = 'xm-note-' + slug;

    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}

    var saveBtn = bar.querySelector('[data-act="save"]');
    var shareBtn = bar.querySelector('[data-act="share"]');

    function paint() {
      if (saveBtn) saveBtn.classList.toggle('saved', !!saved.save);
    }

    function persist() {
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
    }

    if (saveBtn) saveBtn.addEventListener('click', function () {
      saved.save = !saved.save; persist(); paint();
    });

    if (shareBtn) shareBtn.addEventListener('click', function () {
      var data = { title: document.title, url: location.href };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      if (navigator.clipboard) {
        navigator.clipboard.writeText(location.href).then(function () {
          var t = shareBtn.querySelector('span');
          if (t) { var old = t.textContent; t.textContent = '已复制'; setTimeout(function () { t.textContent = old; }, 1400); }
        }).catch(function () {});
      }
    });

    paint();

    var follow = document.querySelector('.follow');
    if (follow) {
      var FKEY = 'xm-follow';
      var on = false;
      try { on = localStorage.getItem(FKEY) === '1'; } catch (e) {}
      var syncFollow = function () {
        follow.classList.toggle('on', on);
        follow.textContent = on ? '已关注' : '关注';
      };
      syncFollow();
      follow.addEventListener('click', function () {
        on = !on;
        try { localStorage.setItem(FKEY, on ? '1' : '0'); } catch (e) {}
        syncFollow();
      });
    }
  }

  /* ================= 账号 / 评论 / 点赞（本机存储） =================
     没有后端，数据只存在当前浏览器（localStorage）。
     要变成多用户共享，把下面 Store 的几个方法换成 Supabase/REST 即可。 */
  var K = { users: 'xm-users', me: 'xm-me', likes: 'xm-likes', cmt: 'xm-cmt' };

  function dbGet(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v === null ? def : v; }
    catch (e) { return def; }
  }
  function dbSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }

  function hash(s) {
    // 只是本机存储，不做安全承诺；有 subtle 就用 SHA-256
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ('0' + b.toString(16)).slice(-2);
        }).join('');
      }).catch(function () { return simpleHash(s); });
    }
    return Promise.resolve(simpleHash(s));
  }
  function simpleHash(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) & 0xffffffff;
    return 'h' + Math.abs(h);
  }

  function hue(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return h;
  }
  function avatarStyle(name) {
    var h = hue(name || '?');
    return 'background:linear-gradient(135deg,hsl(' + h + ',78%,62%),hsl(' + ((h + 40) % 360) + ',72%,50%))';
  }
  function initial(name) { return (name || '?').trim().charAt(0).toUpperCase(); }

  function me() { return dbGet(K.me, null); }
  function setMe(u) {
    if (u) dbSet(K.me, u); else localStorage.removeItem(K.me);
    paintUserChip();
  }

  function timeAgo(ts) {
    var d = Date.now() - ts;
    if (d < 60000) return '刚刚';
    if (d < 3600000) return Math.floor(d / 60000) + ' 分钟前';
    if (d < 86400000) return Math.floor(d / 3600000) + ' 小时前';
    if (d < 604800000) return Math.floor(d / 86400000) + ' 天前';
    var dt = new Date(ts);
    return dt.getFullYear() + '.' + (dt.getMonth() + 1) + '.' + dt.getDate();
  }

  /* -------- 点赞 -------- */
  function likesOf(slug) {
    var all = dbGet(K.likes, {});
    return all[slug] || [];
  }
  function toggleLike(slug) {
    var u = me();
    if (!u) { openAuth('登录后才能点赞'); return false; }
    var all = dbGet(K.likes, {});
    var arr = all[slug] || [];
    var i = arr.indexOf(u.id);
    if (i === -1) arr.push(u.id); else arr.splice(i, 1);
    all[slug] = arr;
    dbSet(K.likes, all);
    return i === -1;
  }

  /* -------- 评论 -------- */
  function commentsOf(slug) {
    var all = dbGet(K.cmt, {});
    return all[slug] || [];
  }
  function addComment(slug, text) {
    var u = me();
    if (!u) return null;
    var all = dbGet(K.cmt, {});
    var arr = all[slug] || [];
    var c = { id: 'c' + Date.now().toString(36), uid: u.id, name: u.name, text: text, at: Date.now(), likes: [] };
    arr.unshift(c);
    all[slug] = arr;
    dbSet(K.cmt, all);
    return c;
  }

  /* -------- 登录弹窗 -------- */
  var authEl = null;

  function buildAuthModal() {
    var wrap = document.createElement('div');
    wrap.className = 'um-mask';
    wrap.id = 'umMask';
    wrap.hidden = true;
    wrap.innerHTML =
      '<div class="um-box" role="dialog" aria-modal="true" aria-label="登录或注册">' +
        '<button class="um-x" type="button" aria-label="关闭">×</button>' +
        '<div class="um-brand"><span class="um-logo">木</span><b>小木笔记</b></div>' +
        '<p class="um-tip" id="umTip">登录后可以评论、点赞</p>' +
        '<div class="um-tabs">' +
          '<button type="button" class="um-tab on" data-mode="login">登录</button>' +
          '<button type="button" class="um-tab" data-mode="reg">注册</button>' +
        '</div>' +
        '<label class="um-field"><span>昵称</span><input id="umName" type="text" maxlength="16" autocomplete="username" placeholder="给自己起个名字"></label>' +
        '<label class="um-field"><span>密码</span><input id="umPass" type="password" maxlength="32" autocomplete="current-password" placeholder="至少 4 位"></label>' +
        '<button class="um-go" id="umGo" type="button">登录</button>' +
        '<p class="um-note">账号只存在这台浏览器里，换设备或清缓存会丢。</p>' +
      '</div>';
    document.body.appendChild(wrap);
    return wrap;
  }

  function openAuth(tip) {
    if (!authEl) authEl = buildAuthModal();
    authEl.hidden = false;
    var t = authEl.querySelector('#umTip');
    if (t && tip) t.textContent = tip;
    setTimeout(function () { var n = authEl.querySelector('#umName'); if (n) n.focus(); }, 30);
  }

  function closeAuth() { if (authEl) authEl.hidden = true; }

  function bindAuth() {
    if (!authEl) return;
    var mode = 'login';
    var go = authEl.querySelector('#umGo');

    authEl.addEventListener('click', function (e) {
      if (e.target === authEl || e.target.classList.contains('um-x')) closeAuth();
    });
    authEl.querySelectorAll('.um-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-mode');
        authEl.querySelectorAll('.um-tab').forEach(function (x) { x.classList.toggle('on', x === b); });
        go.textContent = mode === 'login' ? '登录' : '注册并登录';
        authEl.querySelector('#umTip').textContent = mode === 'login' ? '登录后可以评论、点赞' : '起个昵称，设个密码，马上就能用';
      });
    });
    go.addEventListener('click', function () {
      var name = authEl.querySelector('#umName').value.trim();
      var pass = authEl.querySelector('#umPass').value;
      var tip = authEl.querySelector('#umTip');
      if (!name) { tip.textContent = '先填个昵称'; return; }
      if (pass.length < 4) { tip.textContent = '密码至少 4 位'; return; }
      go.disabled = true;
      hash(name.toLowerCase() + ':' + pass).then(function (h) {
        var users = dbGet(K.users, []);
        var found = users.filter(function (u) { return u.name.toLowerCase() === name.toLowerCase(); })[0];
        if (mode === 'reg') {
          if (found) { tip.textContent = '这个昵称被注册了，换一个'; go.disabled = false; return; }
          var u = { id: 'u' + Date.now().toString(36), name: name, hash: h, at: Date.now() };
          users.push(u); dbSet(K.users, users);
          setMe({ id: u.id, name: u.name });
          closeAuth(); afterAuth();
        } else {
          if (!found || found.hash !== h) { tip.textContent = '昵称或密码不对'; go.disabled = false; return; }
          setMe({ id: found.id, name: found.name });
          closeAuth(); afterAuth();
        }
        go.disabled = false;
      });
    });
  }

  function paintComposerAva() {
    var a = document.getElementById('cmtMeAva');
    if (!a) return;
    var u = me();
    a.style.cssText = avatarStyle(u ? u.name : '?');
    a.textContent = u ? initial(u.name) : '?';
  }

  function afterAuth() {
    paintComposerAva();
    paintComments();
    paintLike();
  }

  /* -------- 顶栏用户入口 -------- */
  function paintUserChip() {
    var chip = document.getElementById('uChip');
    if (!chip) return;
    var u = me();
    if (u) {
      chip.classList.add('in');
      chip.innerHTML = '<i class="u-ava" style="' + avatarStyle(u.name) + '">' + esc(initial(u.name)) + '</i><span>' + esc(u.name) + '</span>';
      chip.title = '点击退出登录';
    } else {
      chip.classList.remove('in');
      chip.innerHTML = '<span>登录</span>';
      chip.title = '登录 / 注册';
    }
  }

  function initAuth() {
    var header = document.querySelector('.site-header .header-in') || document.querySelector('.site-header');
    if (!header) return;
    var chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'u-chip';
    chip.id = 'uChip';
    var themeBtn = header.querySelector('.theme');
    if (themeBtn) header.insertBefore(chip, themeBtn); else header.appendChild(chip);

    chip.addEventListener('click', function () {
      var u = me();
      if (!u) { openAuth(); return; }
      if (window.confirm('退出登录？')) { setMe(null); afterAuth(); }
    });

    authEl = buildAuthModal();
    bindAuth();
    paintUserChip();
  }

  /* -------- 评论区块 -------- */
  var commentSlug = '';

  function paintComments() {
    var box = document.getElementById('cmtList');
    if (!box) return;
    var list = commentsOf(commentSlug);
    var u = me();

    if (!list.length) {
      box.innerHTML = '<p class="cmt-empty">还没有评论，来说第一句。</p>';
    } else {
      box.innerHTML = list.map(function (c) {
        var liked = u && c.likes.indexOf(u.id) !== -1;
        var mine = u && c.uid === u.id;
        return '<div class="cmt" data-id="' + c.id + '">' +
          '<i class="cmt-ava" style="' + avatarStyle(c.name) + '">' + esc(initial(c.name)) + '</i>' +
          '<div class="cmt-main">' +
            '<div class="cmt-top"><b>' + esc(c.name) + '</b><span>' + timeAgo(c.at) + '</span>' +
              (mine ? '<button class="cmt-del" type="button">删除</button>' : '') + '</div>' +
            '<p class="cmt-text">' + esc(c.text).replace(/\n/g, '<br>') + '</p>' +
            '<button class="cmt-like' + (liked ? ' on' : '') + '" type="button">' +
              '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-9.3A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7 3.7C19 15.6 12 20 12 20z"/></svg>' +
              '<span>' + (c.likes.length || '') + '</span></button>' +
          '</div></div>';
      }).join('');
    }

    var cnt = document.getElementById('cmtCount');
    if (cnt) cnt.textContent = list.length ? '(' + list.length + ')' : '';

    var form = document.getElementById('cmtForm');
    if (form) {
      form.hidden = !u;
      var ask = document.getElementById('cmtAsk');
      if (ask) ask.hidden = !!u;
    }
  }

  function initComments() {
    var main = document.querySelector('main.note');
    if (!main) return;
    var pager = main.querySelector('.pager');
    commentSlug = (location.pathname.split('/').pop() || 'note').replace(/\.html$/, '');
    var u = me();

    var sec = document.createElement('section');
    sec.className = 'cmt-sec';
    sec.innerHTML =
      '<h3 class="cmt-head">评论 <span id="cmtCount"></span></h3>' +
      '<div class="cmt-box">' +
        '<i class="cmt-ava" id="cmtMeAva" style="' + avatarStyle(u ? u.name : '?') + '">' + esc(u ? initial(u.name) : '?') + '</i>' +
        '<div class="cmt-write">' +
          '<form id="cmtForm" autocomplete="off">' +
            '<textarea id="cmtInput" rows="2" maxlength="300" placeholder="说点什么…（Ctrl+Enter 发送）"></textarea>' +
            '<div class="cmt-acts"><span id="cmtLeft">0/300</span><button type="submit">发布</button></div>' +
          '</form>' +
          '<button class="cmt-ask" id="cmtAsk" type="button">登录后参与评论</button>' +
        '</div>' +
      '</div>' +
      '<div id="cmtList"></div>';
    if (pager && pager.parentNode) pager.parentNode.insertBefore(sec, pager);
    else main.appendChild(sec);

    var input = document.getElementById('cmtInput');
    var left = document.getElementById('cmtLeft');
    input.addEventListener('input', function () { left.textContent = input.value.length + '/300'; });
    input.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('cmtForm').dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });

    document.getElementById('cmtForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      if (!me()) { openAuth('登录后才能评论'); return; }
      addComment(commentSlug, text);
      input.value = ''; left.textContent = '0/300';
      paintComments();
    });

    document.getElementById('cmtAsk').addEventListener('click', function () { openAuth('登录后才能评论'); });

    document.getElementById('cmtList').addEventListener('click', function (e) {
      var likeBtn = e.target.closest ? e.target.closest('.cmt-like') : null;
      var delBtn = e.target.closest ? e.target.closest('.cmt-del') : null;
      var item = e.target.closest ? e.target.closest('.cmt') : null;
      if (!item) return;
      var id = item.getAttribute('data-id');
      var all = dbGet(K.cmt, {});
      var arr = all[commentSlug] || [];

      if (delBtn) {
        all[commentSlug] = arr.filter(function (c) { return c.id !== id; });
        dbSet(K.cmt, all); paintComments(); return;
      }
      if (likeBtn) {
        var u = me();
        if (!u) { openAuth('登录后才能点赞'); return; }
        arr.forEach(function (c) {
          if (c.id !== id) return;
          var i = c.likes.indexOf(u.id);
          if (i === -1) c.likes.push(u.id); else c.likes.splice(i, 1);
        });
        dbSet(K.cmt, all); paintComments();
      }
    });

    paintComments();
  }

  /* -------- 点赞按钮（覆盖 initNoteActions 里的本机标记） -------- */
  function paintLike() {
    var bar = document.querySelector('.action-bar');
    if (!bar) return;
    var btn = bar.querySelector('[data-act="like"]');
    if (!btn) return;
    var slug = (location.pathname.split('/').pop() || 'note').replace(/\.html$/, '');
    var arr = likesOf(slug);
    var u = me();
    var on = !!(u && arr.indexOf(u.id) !== -1);
    btn.classList.toggle('liked', on);
    var n = btn.querySelector('.num');
    if (n) n.textContent = arr.length;
  }

  function bindLike() {
    var bar = document.querySelector('.action-bar');
    if (!bar) return;
    var btn = bar.querySelector('[data-act="like"]');
    if (!btn) return;
    var slug = (location.pathname.split('/').pop() || 'note').replace(/\.html$/, '');
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var nowOn = toggleLike(slug);
      paintLike();
      if (nowOn) btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
    });
    paintLike();
  }

  /* ---------------- 启动 ---------------- */
  // 暴露给 write.html 的实时预览用
  window.XM = { highlight: highlight };

  function boot() {
    initTheme();
    initAuth();
    initComments();
    bindLike();
    decorateCodeBlocks();
    initCopy();
    initScroll();
    initFilter();
    initNoteActions();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();