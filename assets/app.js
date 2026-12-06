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

    var likeBtn = bar.querySelector('[data-act="like"]');
    var saveBtn = bar.querySelector('[data-act="save"]');
    var shareBtn = bar.querySelector('[data-act="share"]');

    function paint() {
      if (likeBtn) {
        likeBtn.classList.toggle('liked', !!saved.like);
        var n = likeBtn.querySelector('.num');
        if (n) n.textContent = saved.like ? 1 : 0;
      }
      if (saveBtn) saveBtn.classList.toggle('saved', !!saved.save);
    }

    function persist() {
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
    }

    if (likeBtn) likeBtn.addEventListener('click', function () {
      saved.like = !saved.like; persist(); paint();
      likeBtn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
    });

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

  /* ---------------- 启动 ---------------- */
  // 暴露给 write.html 的实时预览用
  window.XM = { highlight: highlight };

  function boot() {
    initTheme();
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