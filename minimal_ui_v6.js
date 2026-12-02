/*!
 * Minimal UI v6.0 — единый плагин для Lampa
 * Минимализм (стили) + метки на постере + карточка фильма в стиле Apple TV + фон/трейлер + подсказки поиска.
 *
 * Что нового в v6:
 *  - ПРЕДЗАГРУЗКА: постеры всех строк, а также данные, логотип и фон выбранного фильма грузятся заранее в фоне
 *    (пауза, пока нажимаешь кнопки пульта, ограничение одновременных загрузок, свой кэш данных страницы фильма);
 *  - карточка: все скругления (постер, затемнение, плашка серии, рамка выбора) считаются от одного значения —
 *    больше никаких неровных краёв и «ступенек»; затемнение накрывает постер ровно по его форме;
 *  - страница фильма: настройка высоты, положения, ширины текста, числа строк описания, силы затемнения,
 *    показа каждого элемента, кнопок и блоков (актёры, серии, рекомендации…), размера окна «Подробнее».
 *
 * ES5, без MutationObserver. Перед установкой удали v5 (и v4) и исходные плагины (obsidian, minimal, appleTV, cardify, suggest).
 */
(function () {
    'use strict';
    if (typeof Lampa === 'undefined' || window.plugin_minimal_ui_v4 || window.plugin_minimal_ui_v5 || window.plugin_minimal_ui_v6) return;
    window.plugin_minimal_ui_v4 = window.plugin_minimal_ui_v5 = window.plugin_minimal_ui_v6 = true;

    var STYLE_ID = 'mu-style', COMPONENT = 'minimal_ui';
    // сторонние сервисы из исходных плагинов (токены принадлежат авторам Obsidian, могут быть ограничены или отозваны)
    var QUALITY_API = [{ url: 'https://apbugall.org', token: '8da1c9beda9545174264dc9f63a77d' },
        { url: 'https://apbugall.org', token: 'd317441359e505c343c2063edc97e7' }];
    var SUGGEST_API = 'https://kinoapi.lampac.dev/api/v1/search/suggest';
    var TV = false, LITE = false, appleOn = false, DEF = {};

    // ---------- утилиты ----------
    function merge(a, b) { var r = {}, k; for (k in a) if (a.hasOwnProperty(k)) r[k] = a[k]; for (k in b) if (b.hasOwnProperty(k)) r[k] = b[k]; return r; }
    function pick(a) { return a && a.length ? a[Math.floor(Math.random() * a.length)] : null; }
    function debounce(fn, ms) { var t; return function () { var c = this, a = arguments; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; }
    function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
    function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function get(k) { var v = Lampa.Storage.get(k, DEF[k]); return (v === undefined || v === null || v === '') ? DEF[k] : v; }
    function str(k) { return String(get(k)); }
    function on(k) { var v = get(k); return v === true || v === 'true'; }
    function log(m, e) { try { console.log('MinimalUI', m, e || ''); } catch (x) {} }

    function Cache(key, size, ttl) {
        var d = {}, o = [];
        var save = debounce(function () { try { Lampa.Storage.set(key, { v: 4, d: d, o: o }); } catch (e) {} }, 4000);
        try { var s = Lampa.Storage.get(key, {}); if (s && s.v === 4) { d = s.d || {}; o = s.o || []; } } catch (e) {}
        this.get = function (k) {
            var e = d[k]; if (!e) return null;
            if (Date.now() - e.t > ttl) { delete d[k]; var i = o.indexOf(k); if (i > -1) o.splice(i, 1); save(); return null; }
            return e.v;
        };
        this.set = function (k, v) { if (!d[k]) { o.push(k); while (o.length > size) delete d[o.shift()]; } d[k] = { t: Date.now(), v: v }; save(); };
        this.clear = function () { d = {}; o = []; save(); };
    }
    var qCache, pCache;

    // ---------- профиль производительности ----------
    // Samsung 2020 = Tizen 5.5 (Chromium 69), 2021 = Tizen 6.0 (Chromium 76); Tizen 6.5 (2022) и новее — полный режим
    function detectLite() {
        var ua = navigator.userAgent || '', m = /Tizen[ \/]?(\d+)(?:\.(\d+))?/i.exec(ua);
        if (m) return parseFloat(m[1] + '.' + (m[2] || '0')) < 6.5;
        m = /Chrome\/(\d+)/.exec(ua);
        if (m) return parseInt(m[1], 10) < 80;
        return /Web0S|webOS|SMART-TV|NetCast/i.test(ua);
    }
    function lite() { var p = str('mu_perf'); return p === 'lite' || (p !== 'full' && LITE); }
    function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
    function motion() {
        var m = str('mu_motion');
        if (m !== 'full' && m !== 'lite' && m !== 'off') m = lite() ? 'lite' : 'full';
        return (m !== 'off' && reducedMotion()) ? 'off' : m;
    }

    // ---------- тексты ----------
    var I18N = {
        ru: { movie: 'Фильм', tv: 'Сериал', more: 'Подробнее', ends: 'Закончится в', seas: 'сез.', ep: 'эп.', st_ret: 'Выходит', st_end: 'Завершён', st_canc: 'Закрыт', st_prod: 'В производстве', st_plan: 'Анонсирован', soon: 'Скоро', next: 'Следующая серия', today: 'сегодня', tomorrow: 'завтра', inn: 'через %n дн.', orig: 'Оригинальное название', date: 'Дата выхода', runtime: 'Длительность', status: 'Статус', seasons: 'Сезоны', last: 'Последняя серия', dir: 'Режиссёр', cre: 'Создатели', cast: 'В ролях', ctr: 'Страны', lng: 'Языки', stu: 'Студии', net: 'Канал', bud: 'Бюджет', rev: 'Сборы', age: 'Возраст', col: 'Франшиза', rate: 'Оценка TMDB', votes: 'голосов', gen: 'Жанры' },
        uk: { movie: 'Фільм', tv: 'Серіал', more: 'Докладніше', ends: 'Закінчиться о', seas: 'сез.', ep: 'еп.', st_ret: 'Виходить', st_end: 'Завершено', st_canc: 'Закрито', st_prod: 'У виробництві', st_plan: 'Анонсовано', soon: 'Скоро', next: 'Наступна серія', today: 'сьогодні', tomorrow: 'завтра', inn: 'через %n дн.', orig: 'Оригінальна назва', date: 'Дата виходу', runtime: 'Тривалість', status: 'Статус', seasons: 'Сезони', last: 'Остання серія', dir: 'Режисер', cre: 'Автори', cast: 'У ролях', ctr: 'Країни', lng: 'Мови', stu: 'Студії', net: 'Канал', bud: 'Бюджет', rev: 'Збори', age: 'Вік', col: 'Франшиза', rate: 'Оцінка TMDB', votes: 'голосів', gen: 'Жанри' },
        en: { movie: 'Movie', tv: 'TV Series', more: 'Details', ends: 'Ends at', seas: 'seas.', ep: 'ep.', st_ret: 'Airing', st_end: 'Ended', st_canc: 'Canceled', st_prod: 'In production', st_plan: 'Announced', soon: 'Coming soon', next: 'Next episode', today: 'today', tomorrow: 'tomorrow', inn: 'in %n days', orig: 'Original title', date: 'Release date', runtime: 'Runtime', status: 'Status', seasons: 'Seasons', last: 'Last episode', dir: 'Director', cre: 'Created by', cast: 'Cast', ctr: 'Countries', lng: 'Languages', stu: 'Studios', net: 'Network', bud: 'Budget', rev: 'Box office', age: 'Rating', col: 'Franchise', rate: 'TMDB score', votes: 'votes', gen: 'Genres' }
    };
    I18N.be = I18N.ru;
    function T() { return I18N[Lampa.Storage.get('language', 'ru')] || I18N.en; }

    // ---------- значения по умолчанию и пресеты ----------
    var BASE = {
        mu_perf: 'auto', mu_bg: 'graphite', mu_accent: 'def', mu_radius: 'soft', mu_backdrop: 'dim', mu_light: true, mu_motion: 'auto', mu_imgq: 'def',
        mu_meta: true, mu_text: 'always', mu_m_rating: true, mu_m_quality: true, mu_m_year: true, mu_m_genres: false, mu_m_episode: false, mu_m_color: true,
        mu_frame: 'thin', mu_scale: 's',
        mu_menu: 'min', mu_logo: false, mu_clock: true, mu_head_dim: true,
        mu_full: 'def', mu_btn: 'focus', mu_rate: true, mu_tagline: false,
        mu_ap_facts: true, mu_ap_series: true, mu_ap_tag: true, mu_ap_rate: true, mu_ap_overlay: true, mu_ap_logo: '100', mu_ap_text: '100',
        mu_ap_align: 'bottom', mu_ap_h: '80', mu_ap_w: '36', mu_ap_lines: '4', mu_ap_dim: 'normal',
        mu_ap_type: true, mu_ap_net: true, mu_ap_age: true, mu_ap_descr: true, mu_ap_b_book: true, mu_ap_b_react: true,
        mu_sec_persons: true, mu_sec_episodes: true, mu_sec_recs: true, mu_sec_similar: true, mu_sec_collection: true,
        mu_ov_w: '66', mu_ov_fs: '100',
        mu_pre_img: true, mu_pre_full: true, mu_pre_idle: true, mu_pre_conn: 'auto',
        mu_slide_time: '8000', mu_slide_q: 'w1280',
        mu_suggest: true, mu_suggest_min: '3'
    };
    function preset(name) {
        if (name === 'minimal') return merge(DEF, {});
        if (name === 'oled') return merge(DEF, { mu_bg: 'black', mu_radius: 'sharp', mu_backdrop: 'off', mu_frame: 'thin' });
        if (name === 'classic') return {
            mu_bg: 'def', mu_accent: 'def', mu_radius: 'def', mu_backdrop: 'def', mu_light: false, mu_motion: 'off', mu_imgq: 'def',
            mu_meta: false, mu_text: 'always', mu_frame: 'def', mu_scale: 'none', mu_menu: 'def', mu_logo: true, mu_clock: true, mu_head_dim: false,
            mu_btn: 'always', mu_rate: true, mu_tagline: true, mu_poster: false, mu_bgmode: 'off'
        };
        return null;
    }

    var COLORS = { blue: '#4c8dff', green: '#3ddc84', amber: '#ffb300', red: '#ff5252', violet: '#a46bff' };
    var BG = { graphite: ['#121315', '#18191c'], black: ['#000', '#0a0a0a'] };
    var RADIUS = { sharp: ['0em', '0em', '0em', '0em'], soft: ['.5em', '.4em', '.7em', '1.1em'], round: ['1.1em', '1.2em', '1.4em', '1.8em'] };
    var SCALE = { s: '1.04', m: '1.07' };
    var FOCUSABLE = ['.menu__item', '.settings-folder', '.settings-param', '.selectbox-item', '.simple-button', '.full-start__button', '.head__action', '.modal__button'];
    var CONTROLS = ['.menu__item', '.settings-folder', '.settings-param', '.selectbox-item', '.simple-button', '.full-start__button', '.modal__button', '.torrent-item', '.online-prestige'];
    var RVL = ['.mu-ap__logo', '.mu-ap__meta', '.mu-ap__ratings', '.mu-ap__tag', '.mu-ap__dw', '.mu-ap__info', '.mu-ap__status'];
    var P = 'body:not(.true--mobile) ';

    // ---------- CSS-модули (только то, что понимает Chromium 56+) ----------
    var META_CSS = [
        '.card--mu .card__view{background:#202226;border-radius:var(--mu-r);overflow:hidden}',
        '.card--mu .card__view.mu-loaded{background:transparent}',
        '.card--mu .card__img{opacity:0;position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;border-radius:var(--mu-r)}',
        '.card--mu .card__img.mu-ready,body.light--version .card--mu .card__img{opacity:1}',
        '.card--mu .card__quality{display:none}',
        '.card--mu .card__marker{right:.4em;top:.4em;left:auto;bottom:auto}',
        '.card--mu .card__icons{top:2.2em}',
        '.card--mu.card--tv .card__type{display:none}',
        '.card--mu.card--tv .card__type.mu-ep{display:flex;box-sizing:border-box;left:0;top:0;padding:.5em .8em;border-radius:0 0 calc(var(--mu-r)*.6) 0;color:#fff;background:rgba(0,0,0,.8);font-size:.85em;font-weight:700;line-height:1;white-space:nowrap}',
        // затемнение — слой ровно по форме постера (inset:0 + тот же радиус), градиент только снизу
        '.card--mu .card__metadata{position:absolute;left:-1px;top:0;right:-1px;bottom:-1px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;padding:0 calc(.7em + 1px) calc(.65em + 1px);color:#fff;border-radius:var(--mu-r);pointer-events:none;background:linear-gradient(to top,rgba(0,0,0,.92) 0,rgba(0,0,0,.72) 24%,rgba(0,0,0,.32) 42%,rgba(0,0,0,0) 60%)}',
        '.card--mu .card__metadata>*{flex-shrink:0}',
        '.card--wide .card__metadata{background:none;z-index:1}',
        '.metadata__genres{font-size:.85em;opacity:.9;margin-bottom:.3em}',
        '.metadata__title{font-size:1.2em;font-weight:600;line-height:1.2;max-height:2.4em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
        '.metadata__bottom{margin-top:.4em;display:flex;align-items:center;justify-content:space-between;font-size:.95em;font-weight:600;line-height:1.2}',
        '.metadata__bottom>div{display:flex;align-items:center}',
        '.metadata__rating{margin-right:.6em;color:#ffd54a}',
        '.metadata__rating:before{content:"\\2605\\00a0"}',
        '.rating-excellent{color:#81c784}.rating-good{color:#64b5f6}.rating-average{color:#ff9800}.rating-poor{color:#ff7043}.rating-terrible{color:#e53935}',
        '.metadata__quality{margin-right:.6em;text-transform:uppercase}',
        '.mu-q-4k{color:#66bb6a}.mu-q-hd{color:#42a5f5}.mu-q-ts{color:#ef5350}',
        '.mu-nocolor{color:#fff!important}',
        '.metadata__year{opacity:.85;font-weight:500}'
    ].join('');

    var APPLE_CSS = [
        '.mu-apple .full-start-new__body{height:var(--mu-ap-h,80vh)}',
        '.mu-apple .full-start-new__right{display:flex;align-items:var(--mu-ap-al,flex-end)}',
        '.mu-apple .full-start-new__title{font-size:2.5em;font-weight:700;line-height:1.2;margin-bottom:.5em}',
        '.mu-ap__logo{margin-bottom:.6em}',
        '.mu-ap__logo img{display:block;max-width:calc(35vw*var(--mu-logo,1));max-height:calc(180px*var(--mu-logo,1));width:auto;height:auto;object-fit:contain;object-position:left center}',
        '.mu-ap__wrap{font-size:calc(100%*var(--mu-text,1))}',
        '.mu-ap__meta{display:flex;align-items:center;color:#fff;font-size:1.1em;margin-bottom:.6em;line-height:1}',
        '.mu-ap__net{display:inline-flex;align-items:center;margin-right:1em}',
        '.mu-ap__net img{display:block;max-height:1em;width:auto;-webkit-filter:brightness(0) invert(1);filter:brightness(0) invert(1)}',
        '.mu-ap__meta .full-start__pg{margin:0 0 0 .8em;padding:.25em .55em;font-size:.85em;font-weight:600;border:1.5px solid rgba(255,255,255,.55);border-radius:.3em;line-height:1}',
        '.mu-ap__ratings{display:flex;align-items:center;margin-bottom:.6em}',
        '.mu-ap__ratings>div{display:flex;align-items:center;margin-right:1.2em;font-size:1.15em;font-weight:700}',
        '.mu-ap__rl{margin-right:.45em;font-size:.75em;font-weight:600;opacity:.75}',
        '.mu-ap__tag{color:rgba(255,255,255,.85);font-style:italic;font-size:1.05em;line-height:1.4;margin-bottom:.5em;max-width:calc(var(--mu-w,36vw)*var(--mu-text,1))}',
        '.mu-ap__dw{background:transparent;padding:.2em .4em;margin:0 0 .4em -.4em;border-radius:.8em;width:-webkit-fit-content;width:fit-content}',
        '.mu-ap__dw.focus{background:rgba(255,255,255,.22)}',
        '.mu-ap__descr{color:rgba(255,255,255,.8);font-size:1em;line-height:1.5;max-width:calc(var(--mu-w,36vw)*var(--mu-text,1));display:-webkit-box;-webkit-line-clamp:var(--mu-lines,4);-webkit-box-orient:vertical;overflow:hidden}',
        '.focus .mu-ap__descr{color:#fff}',
        '.mu-ap__info{display:flex;flex-wrap:wrap;align-items:center;color:rgba(255,255,255,.9);font-size:1.05em;line-height:1.4;margin-bottom:.4em}',
        '.mu-ap__info>span{margin-right:1.1em;white-space:nowrap}',
        '.mu-ap__info .mu-i-ends{opacity:.75}',
        '.mu-ap__status{display:flex;align-items:center;color:rgba(255,255,255,.92);font-size:1.05em;line-height:1.3;margin-bottom:.6em}',
        '.mu-ap__dot{width:.6em;height:.6em;border-radius:50%;background:#3ddc84;margin-right:.55em;flex-shrink:0}',
        '.mu-ap__dot--end{background:#9aa0a6}.mu-ap__dot--wait{background:#ffb300}',
        '.mu-ap__left{flex-grow:1}.mu-ap__right{display:flex;align-items:center;flex-shrink:0;position:relative}',
        '.mu-apple .full-start-new__reactions{margin:0;display:flex;flex-direction:column-reverse;align-items:flex-end}',
        '.mu-apple .full-start-new__reactions:not(.focus)>div:not(:first-child){display:none}',
        '.mu-apple .full-start-new__reactions.focus>div{margin-top:.5em}',
        '.mu-apple .full-start-new__reactions>div:first-child .reaction{display:flex!important;align-items:center!important;background-color:transparent!important}',
        '.mu-apple .full-start-new__reactions>div:first-child .reaction__icon{background-color:rgba(0,0,0,.35)!important;border-radius:5em;padding:.5em;width:2.6em!important;height:2.6em!important}',
        '.mu-apple .full-start-new__rate-line{margin:0;height:0;overflow:hidden;opacity:0;pointer-events:none}',
        '.mu-apple .full-start__status{display:none}',
        // фон: картинка и затемнение всегда одной ширины — никаких полос
        '.mu-apple .full-start__background{height:calc(100% + 6em);left:0!important;width:100%!important;opacity:0!important;animation:none!important;transform:none!important}',
        '.mu-apple .full-start__background.loaded{opacity:1!important}',
        'body:not(.menu--open) .mu-apple .full-start__background{-webkit-mask-image:none;mask-image:none}',
        '.mu-ap__overlay:after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;background:#0d0e10;opacity:0}',
        // серии
        '.mu-apple .full-episode--small{width:20em!important;height:auto!important;margin-right:1.5em!important;background:none!important;display:flex!important;flex-direction:column!important}',
        '.mu-apple .full-episode__img{padding-bottom:56.25%!important;border-radius:.8em!important;margin-bottom:.9em!important;background:rgba(255,255,255,.06)!important;position:relative!important;overflow:hidden!important}',
        '.mu-apple .full-episode.focus .full-episode__img{box-shadow:0 0 0 .15em #fff!important}',
        '.mu-apple .full-episode__img img{border-radius:.8em!important;object-fit:cover!important}',
        '.mu-apple .full-episode--next .full-episode__img:after{border:none!important}',
        '.mu-apple .full-episode__time{position:absolute;bottom:.8em;left:.8em;background:rgba(0,0,0,.65);padding:.2em .5em;border-radius:.4em;font-size:.85em;font-weight:600;color:#fff;z-index:2}',
        '.mu-apple .full-episode__time:empty{display:none}',
        '.mu-apple .full-episode__body{position:static!important;display:flex!important;flex-direction:column!important;background:none!important;padding:0!important;opacity:.75}',
        '.mu-apple .full-episode.focus .full-episode__body{opacity:1}',
        '.mu-apple .full-episode__num{font-size:.85em!important;font-weight:600!important;color:rgba(255,255,255,.6)!important;margin-bottom:.2em!important}',
        '.mu-apple .full-episode__name{font-size:1.1em!important;font-weight:600!important;color:#fff!important;margin-bottom:.4em!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}',
        '.mu-apple .full-episode__overview{font-size:.9em!important;line-height:1.4!important;color:rgba(255,255,255,.65)!important;display:-webkit-box!important;-webkit-line-clamp:2!important;-webkit-box-orient:vertical!important;overflow:hidden!important;height:2.8em!important;margin-bottom:.6em!important}',
        '.mu-apple .full-episode__date{font-size:.85em!important;color:rgba(255,255,255,.5)!important}',
        '.mu-apple .full-episode__viewed{top:.8em!important;right:.8em!important;background:rgba(0,0,0,.55)!important;border-radius:50%!important;padding:.3em!important}',
        // персоны
        '.mu-apple .full-person{display:flex!important;flex-direction:column!important;align-items:center!important;width:10.7em!important;background:none!important;animation:none!important}',
        '.mu-apple .full-person__photo{width:9.4em!important;height:9.4em!important;margin:0 0 .3em!important;border-radius:50%!important;overflow:hidden!important;background:rgba(255,255,255,.06)!important;flex-shrink:0!important}',
        '.mu-apple .full-person.focus .full-person__photo{box-shadow:0 0 0 .15em #fff}',
        '.mu-apple .full-person__photo img{width:100%!important;height:100%!important;object-fit:cover!important;border-radius:50%!important}',
        '.mu-apple.mu-poster-high .full-person__photo img{object-position:center calc(50% + 20px)!important}',
        '.mu-apple .full-person__photo img[src*="actor.svg"],.mu-apple .full-person__photo img[src*="img_broken.svg"]{object-position:center!important}',
        '.mu-apple .full-person__body{display:flex!important;flex-direction:column!important;align-items:center!important;text-align:center!important;width:100%!important}',
        '.mu-apple .full-person__name,.mu-apple .full-person__role{width:100%;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}',
        '.mu-apple .full-person__name{font-size:1.05em!important;font-weight:600!important;color:#fff!important}',
        '.mu-apple .full-person__role{font-size:.9em!important;color:rgba(255,255,255,.65)!important}',
        '.mu-apple .full-person.focus .full-person__role{color:#fff!important}',
        // окно «Подробнее»
        '.mu-ov{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;display:flex;align-items:center;justify-content:center;opacity:0;visibility:hidden;pointer-events:none}',
        '.mu-ov.show{opacity:1;visibility:visible;pointer-events:all}',
        '.mu-ov__bg{position:absolute;top:0;left:0;right:0;bottom:0;background:rgba(10,11,13,.95)}',
        '.mu-ov__content{position:relative;z-index:1;width:var(--mu-ov-w,66vw);max-height:86vh;overflow-y:auto;outline:none;font-size:var(--mu-ov-fs,100%)}',
        '.mu-ov__logo{text-align:center;margin-bottom:1em;display:none}.mu-ov__logo img{max-width:40vw;max-height:140px;object-fit:contain}',
        '.mu-ov__title{font-size:2em;font-weight:700;margin-bottom:.3em}',
        '.mu-ov__tag{font-size:1.15em;font-style:italic;color:rgba(255,255,255,.8);margin-bottom:.8em}',
        '.mu-ov__text{font-size:1.2em;line-height:1.55;color:rgba(255,255,255,.92);white-space:pre-wrap;margin-bottom:1.4em}',
        '.mu-ov__grid{display:flex;flex-wrap:wrap}',
        '.mu-ov__it{width:33.333%;box-sizing:border-box;padding:0 1.2em 1.2em 0}',
        '.mu-ov__n{font-size:.95em;color:rgba(255,255,255,.6);margin-bottom:.25em}',
        '.mu-ov__b{font-size:1.1em;line-height:1.35;color:#fff}'
    ].join('');

    var TRAILER_CSS = [
        '.mu-trailer{position:fixed;top:0;left:0;width:100%;height:100%;z-index:0;opacity:0;background:#000;overflow:hidden;display:flex;align-items:center;justify-content:center}',
        '.mu-trailer.on{opacity:1}',
        '.mu-trailer iframe{border:0;width:100%;height:100%;flex-shrink:0;pointer-events:none}',
        '.mu-bg-off .full-start__background:not(.mu-ap__overlay){opacity:0!important}'
    ].join('');

    // ---------- генерация CSS ----------
    function foc(list, extra, pre) { pre = pre || ''; var r = []; list.forEach(function (s) { r.push(pre + s + '.focus' + extra, pre + s + '.hover' + extra); }); return r.join(','); }
    function each(list, extra) { return list.map(function (s) { return s + extra; }).join(','); }
    function fsel(root, inner) { return P + root + '.focus ' + inner + ',' + P + root + '.hover ' + inner; }

    var DIM = { soft: [.6, .35, .08, .5], normal: [.8, .5, .14, .7], strong: [.92, .7, .3, .88] };
    function overlayCss(d) {
        return '.mu-ap__overlay{background:linear-gradient(to right,rgba(10,11,13,' + d[0] + ') 0%,rgba(10,11,13,' + d[1] + ') 28%,rgba(10,11,13,' + d[2] + ') 52%,rgba(10,11,13,0) 68%),linear-gradient(to top,rgba(10,11,13,' + (d[0] - .1).toFixed(2) + ') 0%,rgba(10,11,13,0) 38%)}' +
            '.mu-ap__overlay.mu-scrolled:after{opacity:' + d[3] + '}';
    }
    var SECT = [
        { key: 'mu_sec_persons', names: ['persons', 'actors', 'cast'] },
        { key: 'mu_sec_episodes', names: ['episodes', 'seasons'] },
        { key: 'mu_sec_recs', names: ['recomendations', 'recommendations', 'recommend'] },
        { key: 'mu_sec_similar', names: ['simular', 'similar'] },
        { key: 'mu_sec_collection', names: ['collection', 'collections', 'franchise'] }
    ];
    function build() {
        if (!on('mu_enabled')) return '';
        var css = [], acc = COLORS[str('mu_accent')] || null, rad = RADIUS[str('mu_radius')] || null;
        var mo = motion(), fx = mo === 'full', tr = mo !== 'off';
        var meta = on('mu_meta'), textMode = str('mu_text');

        css.push(':root{--mu-logo:' + ((parseInt(str('mu_ap_logo'), 10) || 100) / 100) + ';--mu-text:' + ((parseInt(str('mu_ap_text'), 10) || 100) / 100) +
            ';--mu-r:' + (rad ? rad[0] : '1em') + ';--mu-ap-h:' + (parseInt(str('mu_ap_h'), 10) || 80) + 'vh;--mu-ap-al:' + (str('mu_ap_align') === 'center' ? 'center' : 'flex-end') +
            ';--mu-w:' + (parseInt(str('mu_ap_w'), 10) || 36) + 'vw;--mu-lines:' + (parseInt(str('mu_ap_lines'), 10) || 4) +
            ';--mu-ov-w:' + (parseInt(str('mu_ov_w'), 10) || 66) + 'vw;--mu-ov-fs:' + (parseInt(str('mu_ov_fs'), 10) || 100) + '%}');

        // 1. общий вид
        var bg = BG[str('mu_bg')];
        if (bg) css.push('html,body{background:' + bg[0] + '!important}.selectbox__content,.modal__content,.settings__content{background-color:' + bg[1] + '!important}');
        var bd = str('mu_backdrop');
        if (bd === 'dim' && !appleOn) css.push('.background{opacity:.35!important}');
        if (bd === 'off') css.push('.background{opacity:0!important}');
        if (on('mu_light')) css.push('.items-line__title,.full-start__title,.full-start-new__title,.menu__text,.head__title{font-weight:300!important}');
        if (acc) css.push(foc(FOCUSABLE, '') + '{background-color:' + acc + '!important}');
        if (rad) {
            css.push(each(CONTROLS, '') + '{border-radius:' + rad[1] + '!important}');
            css.push('.modal__content{border-radius:' + rad[2] + '!important}');
            css.push('.card .card__view,.card .card__img,.full-start__poster,.full-start-new__poster,.full-start__poster img,.full-start-new__poster img{border-radius:' + rad[0] + '!important}');
        }

        // 2. карточки
        if (meta) {
            css.push(META_CSS);
            if (tr) css.push('.card--mu .card__img{transition:opacity .25s ease}');
        }
        if (textMode === 'focus') {
            var tl = meta ? ['.metadata__title', '.metadata__genres'] : ['.card__title', '.card__age'];
            css.push(tl.map(function (x) { return P + '.card ' + x; }).join(',') + '{opacity:0' + (tr ? ';transition:opacity .15s ease' : '') + '}');
            css.push(tl.map(function (x) { return fsel('.card', x); }).join(',') + '{opacity:1}');
        }

        // 3. рамка и увеличение выбранной карточки
        var frame = str('mu_frame'), FR = '.card.focus .card__view::after,.card.hover .card__view::after';
        var sc = fx ? (SCALE[str('mu_scale')] || null) : null;
        var GAP = '.3em', FW = (frame === 'thin' || frame === 'none') ? '.12em' : '.3em';
        if (frame === 'none' && sc) css.push(FR + '{display:none!important}');
        else {
            // наши карточки: рамка — тень вокруг постера (зазор + линия). Она сама повторяет скругление, края не расходятся.
            if (meta) {
                css.push('.card--mu.focus .card__view::after,.card--mu.hover .card__view::after{display:none!important}');
                css.push('.card--mu.focus .card__view,.card--mu.hover .card__view{box-shadow:0 0 0 ' + GAP + ' ' + (bg ? bg[0] : '#101114') + ',0 0 0 calc(' + GAP + ' + ' + FW + ') ' + (acc || '#fff') + '}');
            }
            // остальные карточки: обычная рамка Lampa с ровным радиусом и зазором
            if (rad || acc || frame !== 'def') css.push(FR + '{top:-' + GAP + '!important;left:-' + GAP + '!important;right:-' + GAP + '!important;bottom:-' + GAP + '!important;box-sizing:border-box!important;border-width:' + FW + '!important;border-radius:calc(var(--mu-r) + ' + GAP + ')!important' + (acc ? ';border-color:' + acc + '!important' : '') + '}');
        }
        if (sc) { css.push('.card .card__view{transition:transform .2s ease}'); css.push('.card.focus .card__view,.card.hover .card__view{transform:scale(' + sc + ')}'); }

        // 4. меню и шапка
        if (str('mu_menu') === 'min') {
            css.push('.menu__split{display:none!important}');
            css.push('.menu__item{opacity:.6}');
            css.push(foc(['.menu__item'], '') + ',.menu__item.active{opacity:1}');
        }
        if (!on('mu_clock')) css.push('.head__time{display:none!important}');
        if (!on('mu_logo')) css.push('.head__logo-icon{display:none!important}');
        if (on('mu_head_dim')) {
            css.push('.head__action{opacity:.65}');
            css.push(foc(['.head__action'], '') + '{opacity:1}');
        }

        // 5. страница фильма
        if (appleOn) {
            css.push(APPLE_CSS);
            css.push(overlayCss(DIM[str('mu_ap_dim')] || DIM.normal));
            if (!on('mu_ap_type')) css.push('.mu-ap__mt{display:none!important}');
            if (!on('mu_ap_net')) css.push('.mu-ap__net{display:none!important}');
            if (!on('mu_ap_age')) css.push('.mu-apple .full-start__pg{display:none!important}');
            css.push('.mu-apple .full-start__background{transition:' + (tr ? 'opacity .5s ease-out' : 'none') + '!important}');
            css.push(RVL.join(',') + '{opacity:0' + (fx ? ';-webkit-transform:translateY(14px);transform:translateY(14px)' : '') + (tr ? ';transition:opacity .35s ease' + (fx ? ',transform .35s ease' : '') : '') + '}');
            css.push(each(RVL, '.show') + '{opacity:1;-webkit-transform:none;transform:none}');
            if (tr) css.push('.mu-ap__overlay:after{transition:opacity .3s ease}.mu-ov{transition:opacity .2s ease,visibility .2s}');
            if (fx) css.push('.mu-apple .full-episode--small,.mu-apple .full-person{transition:transform .25s ease}.mu-apple .full-episode--small.focus{transform:scale(1.03)}.mu-apple .full-person.focus{transform:scale(1.06)}');
            if (!on('mu_ap_rate')) css.push('.mu-ap__ratings{display:none!important}');
        }
        if (str('mu_btn') === 'focus') {
            css.push(P + '.full-start__button svg+span{display:none!important}');
            css.push(foc(['.full-start__button'], ' svg+span', P) + '{display:inline-block!important}');
        }
        if (!on('mu_rate')) css.push('.full-start__rate{display:none!important}');
        if (!on('mu_tagline')) css.push('.full--tagline{display:none!important}');
        if (str('mu_bgmode') === 'trailer') css.push(TRAILER_CSS);
        return css.filter(Boolean).join('\n');
    }

    var lastCss = null;
    function apply() {
        var css = build();
        if (css === lastCss) return;
        lastCss = css;
        var s = document.getElementById(STYLE_ID);
        if (!css) { if (s && s.parentNode) s.parentNode.removeChild(s); return; }
        if (!s) { s = document.createElement('style'); s.id = STYLE_ID; document.head.appendChild(s); }
        s.textContent = css;
    }
    var schedule = debounce(apply, 40);

    // ---------- метки на постере: качество, рейтинг, год, постер без текста ----------
    var G = { 28: 'ac', 12: 'ad', 16: 'mv', 35: 'cm', 80: 'cr', 99: 'dc', 18: 'dr', 10751: 'fm', 14: 'fe', 36: 'hi', 27: 'ho', 10402: 'mu', 9648: 'de', 10749: 'md', 878: 'fa', 10770: 'tv', 53: 'tr', 10752: 'mi', 37: 've', 10759: 'aa', 10762: 'ch', 10763: 'nw', 10764: 'rs', 10765: 'hf', 10766: 'op', 10767: 'tc', 10768: 'mp' };
    function genresOf(d) {
        var r = []; (d.genre_ids || []).forEach(function (id) { if (G[id]) r.push(Lampa.Utils.capitalizeFirstLetter(Lampa.Lang.translate('#{filter_genre_' + G[id] + '}'))); });
        return r.slice(0, 2);
    }
    function ratingClass(v) {
        v = parseFloat(v); if (isNaN(v)) return '';
        return v >= 8 ? 'rating-excellent' : v >= 6.5 ? 'rating-good' : v >= 5 ? 'rating-average' : v >= 3 ? 'rating-poor' : 'rating-terrible';
    }
    function isTv(d) { return (d.media_type || (d.first_air_date ? 'tv' : 'movie')) === 'tv'; }
    function cardKey(d) { return d && d.id ? (d.original_name ? 'tv' : 'movie') + '_' + d.id : null; }
    function qualityOf(d) {
        if (!d) return null; var q = Array.isArray(d.quality) ? d.quality.join(', ') : d.quality; if (!q) return null;
        if (d.flags && d.flags.uhd) return '4k';
        if (/(^|,\s*)ts(\s*,|$)/i.test(q)) return 'ts';
        return 'hd';
    }

    // общая очередь сетевых задач: на старых ТВ — 3 запроса одновременно
    var queue = [], active = 0, qPending = {}, pPending = {};
    function limit() { return lite() ? 3 : 6; }
    function pump() { while (active < limit() && queue.length) { active++; queue.shift()(function () { active--; pump(); }); } }
    function task(fn, first) { if (queue.length >= (preMode() === 'max' ? 200 : 40)) return false; if (first) queue.unshift(fn); else queue.push(fn); pump(); return true; }

    function getQuality(card, cb) {
        var key = cardKey(card); if (!key) return;
        var c = qCache.get(key); if (c !== null) { if (c) cb(c); return; }
        if (qPending[key]) { qPending[key].push(cb); return; }
        var t = pick(QUALITY_API), id = card.imdb_id ? 'imdb/' + encodeURIComponent(card.imdb_id) : card.kinopoisk_id ? 'kp/' + encodeURIComponent(card.kinopoisk_id) : 'tmdb/' + encodeURIComponent(card.id);
        var byTmdb = id.indexOf('tmdb/') === 0, tv = key.indexOf('tv_') === 0;
        qPending[key] = [cb];
        var queued = task(function (done) {
            var fin = false, timer;
            function end(q, miss) {
                if (fin) return; fin = true; clearTimeout(timer);
                if (q) qCache.set(key, q); else if (miss) qCache.set(key, '');
                var l = qPending[key]; delete qPending[key];
                if (q && l) l.forEach(function (f) { try { f(q); } catch (e) {} });
                done();
            }
            timer = setTimeout(function () { end(null, false); }, 5000);
            Lampa.Network.silent(t.url + '/v2/movies/' + id, function (r) {
                var d = r && r.data; if (!d) return end(null, false);
                var q = (byTmdb && /serial|tv-show/.test((d.category && d.category.slug) || '') !== tv) ? null : qualityOf(d);
                end(q, !q);
            }, function (r) { end(null, !!(r && r.status === 404)); }, false, { headers: { Authorization: 'Bearer ' + t.token } });
        });
        if (!queued) delete qPending[key];
    }

    function tmdbGet(path, ok, fail) {
        var r = new Lampa.Reguest(); r.timeout(10000);
        r['native'](Lampa.TMDB.api(path + (path.indexOf('?') > -1 ? '&' : '?') + 'api_key=' + Lampa.TMDB.key()), ok, fail);
    }
    function settle(key, v) { var l = pPending[key]; delete pPending[key]; (l || []).forEach(function (f) { try { f(v); } catch (e) {} }); }
    // постер без текста: '' — постера нет, null — ещё не знаем
    function posterOf(card) { var v = pCache.get('p_' + card.media_type + '_' + card.id); return v === null ? undefined : (v || null); }
    function getPoster(card, cb, first) {
        var p = posterOf(card); if (p !== undefined) { setTimeout(function () { cb(p, !!p); }, 0); return; }
        var key = 'p_' + card.media_type + '_' + card.id;
        if (pPending[key]) { pPending[key].push(function (v) { cb(v, !!v); }); return; }
        pPending[key] = [function (v) { cb(v, !!v); }];
        var queued = task(function (done) {
            tmdbGet(card.media_type + '/' + card.id + '/images?include_image_language=null', function (res) {
                var path = res && res.posters && res.posters[0] ? res.posters[0].file_path : '';
                pCache.set(key, path); settle(key, path); done();
            }, function (x) { if (x && x.status === 404) pCache.set(key, ''); settle(key, null); done(); });
        }, first);
        if (!queued) settle(key, null);
    }
    function getEpisode(id, cb) {
        var key = 'e_' + id, c = pCache.get(key); if (c !== null) { if (c) cb(c); return; }
        if (pPending[key]) { pPending[key].push(function (v) { if (v) cb(v); }); return; }
        pPending[key] = [function (v) { if (v) cb(v); }];
        var queued = task(function (done) {
            tmdbGet('tv/' + id, function (res) {
                var l = res && res.last_episode_to_air, e = l ? 'S' + l.season_number + ':E' + l.episode_number : '';
                pCache.set(key, e); settle(key, e); done();
            }, function () { settle(key, null); done(); });
        });
        if (!queued) settle(key, null);
    }
    function tmdbPoster(p) {
        if (!p) return null; if (/^https?:\/\//.test(p) || p.indexOf('//') === 0) return p; if (p.charAt(0) !== '/') p = '/' + p;
        return Lampa.TMDB.image('t/p/' + (Lampa.Storage.field('poster_size') || 'w300') + p);
    }

    function addRating(box, d) {
        if (!on('mu_m_rating')) return;
        var v = parseFloat(d.imdb_rating || d.kp_rating || d.vote_average || 0); if (!v) return;
        var s = el('span', 'metadata__rating ' + (on('mu_m_color') ? ratingClass(v) : 'mu-nocolor')); s.textContent = v.toFixed(1); box.appendChild(s);
    }
    function addQuality(box, d) {
        if (!on('mu_m_quality')) return;
        var s = el('span', 'metadata__quality'); s.style.display = 'none'; box.appendChild(s);
        getQuality(d, function (q) { d.release_quality = q; s.className = 'metadata__quality mu-q-' + q + (on('mu_m_color') ? '' : ' mu-nocolor'); s.textContent = q; s.style.display = ''; });
    }
    function addYear(box, d) {
        if (!on('mu_m_year')) return;
        var y = (d.release_date || d.first_air_date || '').slice(0, 4); if (!y || y === '0000') return;
        var s = el('span', 'metadata__year'); s.textContent = y; box.appendChild(s);
    }
    function buildMeta(c, wide) {
        var view = c.html.querySelector('.card__view'); if (!view) return; var d = c.data;
        var m = el('div', 'card__metadata'), b = el('div', 'metadata__bottom'), l = el('div'), r = el('div');
        if (!wide) {
            if (on('mu_m_genres')) { var g = genresOf(d); if (g.length) { var ge = el('div', 'metadata__genres'); ge.textContent = g.join(', '); m.appendChild(ge); } }
            var tt = d.title || d.name || d.original_title || d.original_name || '';
            if (tt) { var te = el('div', 'metadata__title'); te.textContent = tt; m.appendChild(te); }
        }
        addRating(wide ? r : l, d); addQuality(wide ? r : l, d); addYear(r, d);
        b.appendChild(l); b.appendChild(r); m.appendChild(b); view.appendChild(m);
    }
    function watchImg(im) {
        if (!im || !im.addEventListener) return;
        var f = function () {
            var ok = (im.src || '').indexOf('img_load.svg') === -1, pn = im.parentNode;
            if (ok) im.classList.add('mu-ready'); else im.classList.remove('mu-ready');
            if (pn && pn.classList) { if (ok) pn.classList.add('mu-loaded'); else pn.classList.remove('mu-loaded'); }
        };
        im.addEventListener('load', f); if (im.complete && im.naturalWidth > 0) f();
    }
    function ours(c) { return on('mu_enabled') && on('mu_meta') && c && c.data && (c.data.source == 'tmdb' || c.data.source == 'cub'); }

    function refreshPoster(c) {
        var done = false, timer, t = c.data.poster_path || c.data.backdrop_path, onerr = c.img ? c.img.onerror : null;
        function clr() { try { clearTimeout(c.img_timer); } catch (e) {} try { clearTimeout(c.img_timer_next); } catch (e) {} }
        function fallback() {
            var im = c.img; if (!im || !im.parentNode) return; var u = null;
            if (typeof c.nativePath === 'function') { try { u = c.nativePath.call(c); } catch (e) {} }
            if (!u || u === './img/img_load.svg') u = tmdbPoster(t);
            u = u || './img/img_broken.svg'; c.applied = u; c.posterDone = true; clr();
            if (onerr) { try { im.onerror = onerr; } catch (e) {} } im.src = u;
        }
        function use(u) {
            var im = c.img; if (!im || !im.parentNode) return; c.posterDone = true; c.applied = u; im.onerror = fallback;
            if ((im.src || '').indexOf(u) === -1) { clr(); im.src = u; }
        }
        timer = setTimeout(function () { if (done) return; done = true; fallback(); }, 2500);
        getPoster(c.data, function (path, ok) {
            if (done) return; done = true; clearTimeout(timer);
            var u = ok ? tmdbPoster(path) : null; if (!u) { fallback(); return; }
            var im = c.img; if (!im || !im.parentNode) return;
            if ((im.src || '').indexOf(u) !== -1) { use(u); return; }
            var pre = new Image(); pre.onload = function () { use(u); }; pre.onerror = fallback; pre.src = u;
        }, true);
    }

    function hookCards() {
        var map = Lampa.Maker && Lampa.Maker.map && Lampa.Maker.map('Card');
        if (!map || !map.Card) return log('Maker.map(Card) недоступен — метки на постере отключены');
        var tpl = false, tj = Lampa.Template.js;
        Lampa.Template.js = function (n, v) {
            if (tpl && n === 'card') n = 'card_mu';
            if (appleOn && n === 'full_episode' && v) {
                v.time = v.runtime > 0 ? Lampa.Utils.secondsToTimeHuman(60 * v.runtime).replace(/\./g, '') : '';
                if (v.air_date) { var d = new Date(v.air_date.replace(/-/g, '/')); v.date = d.getDate() + ' ' + Lampa.Lang.translate('month_' + (d.getMonth() + 1) + '_e') + ' ' + d.getFullYear(); }
            }
            return tj.call(Lampa.Template, n, v);
        };
        ['Ratting', 'Release'].forEach(function (k) {
            if (!map[k]) return; var o = map[k].onCreate;
            map[k].onCreate = function () { if (ours(this)) return; if (typeof o === 'function') return o.apply(this, arguments); };
        });
        var oc = map.Card.onCreate;
        map.Card.onCreate = function () {
            var c = this, wide = c.params && c.params.style && c.params.style.name == 'wide', use = ours(c);
            c.mu = use;
            c.muPoster = use && on('mu_poster') && !wide && c.data.original_language;
            if (c.muPoster) {
                c.data.media_type = c.data.media_type || (c.data.first_air_date ? 'tv' : 'movie');
                var cp = posterOf(c.data);
                if (cp === null) c.muPoster = false;
                else {
                    c.applied = cp ? tmdbPoster(cp) : null; c.posterDone = false; c.nativePath = c.getPosterPath;
                    c.getPosterPath = function () { return c.applied || './img/img_load.svg'; };
                }
            }
            tpl = use;
            try { oc.apply(c, arguments); } finally { tpl = false; }
            try { if (c.html) { c.html.__muCard = c; preCard(c, false); $(c.html).on('hover:focus', function () { preFocus(c); }); } } catch (ep) {}
            if (!use) return;
            var dd = c.data;
            watchImg(c.img);
            if (!dd.original_name && !dd.title) return;
            dd.media_type = dd.media_type || (dd.first_air_date ? 'tv' : 'movie');
            buildMeta(c, wide);
        };
        var ov = map.Card.onVisible;
        map.Card.onVisible = function () {
            var c = this;
            if (c.mu && on('mu_m_episode') && isTv(c.data)) {
                var t = c.html.querySelector('.card__type');
                if (t && !t._muEp) { t._muEp = true; getEpisode(c.data.id, function (e) { t.textContent = e; t.classList.add('mu-ep'); }); }
            }
            if (c.muPoster && !c.posterDone) refreshPoster(c);
            ov.apply(c, arguments);
        };
    }
    function addCardTemplate() {
        var d = document.createElement('div'); d.innerHTML = Lampa.Template.string('card'); var a = d.firstElementChild; if (!a) return;
        a.className += ' card--mu';
        ['.card__title', '.card__age'].forEach(function (s) { var n = a.querySelector(s); if (n) n.parentNode.removeChild(n); });
        Lampa.Template.add('card_mu', d.innerHTML);
    }
    // размер постеров/фонов TMDB
    function patchImg() {
        var tm = Lampa.Api && Lampa.Api.sources && Lampa.Api.sources.tmdb; if (!tm || tm.__mu) return; tm.__mu = true;
        var orig = tm.img;
        tm.img = function (path, size) {
            var q = on('mu_enabled') ? str('mu_imgq') : 'def';
            if (q !== 'def') {
                var face = typeof size === 'string' && size.indexOf('_face') !== -1;
                var pl = ['w92', 'w154', 'w185', 'w342', 'w500', 'w780', 'original', 'w300', 'w200'].indexOf(size) > -1 || face;
                var bgs = ['w300', 'w780', 'w1280', 'original'].indexOf(size) > -1 && !face;
                if (pl) size = q === 'low' ? (face ? 'w276_and_h350_face' : 'w300') : q === 'medium' ? (face ? 'w600_and_h900_face' : 'w780') : 'original';
                if (bgs) size = q === 'high' ? 'original' : 'w1280';
            }
            return orig.call(tm, path, size);
        };
        Lampa.Api.img = tm.img;
    }

    // ---------- предзагрузка ----------
    // Картинки и данные грузятся заранее в фоне. Пока пользователь нажимает кнопки пульта, загрузка ждёт,
    // поэтому ТВ не тормозит при листании, а страницы и постеры открываются из кэша.
    var PRE = { q: [], act: 0, seen: {}, seenN: 0, key: 0, tm: null, ft: null, det: {}, detN: 0, full: {}, fullO: [], logo: {}, logoP: {}, loaded: 0 };
    function preMode() { var m = str('mu_pre'); return (m === 'off' || m === 'max') ? m : 'smart'; }
    function preConn() { var c = parseInt(str('mu_pre_conn'), 10); return c > 0 ? c : (lite() ? 2 : 4); }
    function preOk(u) { return typeof u === 'string' && (u.indexOf('http') === 0 || u.indexOf('//') === 0); }
    function preUrl(u, first) {
        if (preMode() === 'off' || !preOk(u) || PRE.seen[u]) return;
        if (!first && PRE.q.length >= (preMode() === 'max' ? 600 : 120)) return;
        if (PRE.seenN > (lite() ? 2500 : 5000)) { PRE.seen = {}; PRE.seenN = 0; }
        PRE.seen[u] = 1; PRE.seenN++;
        if (first) PRE.q.unshift(u); else PRE.q.push(u);
        prePump();
    }
    function prePump() { if (PRE.tm || !PRE.q.length) return; PRE.tm = setTimeout(function () { PRE.tm = null; preRun(); }, 80); }
    function preRun() {
        if (!PRE.q.length) return;
        if (on('mu_pre_idle') && Date.now() - PRE.key < 400) return prePump();
        while (PRE.act < preConn() && PRE.q.length) preLoad(PRE.q.shift());
    }
    function preLoad(u) {
        var im = new Image(), fin = false, t; PRE.act++;
        function end(abort) {
            if (fin) return; fin = true; clearTimeout(t); im.onload = im.onerror = null;
            if (abort === true) { try { im.src = ''; } catch (e) {} } else PRE.loaded++;
            im = null; PRE.act--; prePump();
        }
        im.onload = im.onerror = function () { end(); };
        t = setTimeout(function () { end(true); }, 15000);
        im.src = u;
    }
    function preCard(c, first) {
        if (preMode() === 'off' || !on('mu_pre_img') || !c || !c.data) return;
        var u = null; try { u = typeof c.getPosterPath === 'function' ? c.getPosterPath() : null; } catch (e) {}
        // постер без текста ещё не известен: в максимальном режиме узнаём его заранее, иначе грузим обычный
        if (!preOk(u) && c.muPoster && !c.applied && !c.posterDone && c.data.media_type) {
            if (preMode() !== 'max') { try { if (typeof c.nativePath === 'function') preUrl(c.nativePath.call(c), first); } catch (e1) {} return; }
            getPoster(c.data, function (path, ok) {
                if (ok) preUrl(tmdbPoster(path), first);
                else if (typeof c.nativePath === 'function') { try { preUrl(c.nativePath.call(c), first); } catch (e2) {} }
            }, false);
            return;
        }
        preUrl(u, first);
    }
    function preFocus(c) {
        if (preMode() === 'off' || !on('mu_pre_full')) return;
        clearTimeout(PRE.ft);
        PRE.ft = setTimeout(function () {
            preDetail(c.data, true);
            if (preMode() !== 'max' || !c.html) return;
            var i, nx = c.html, pv = c.html.previousElementSibling;
            for (i = 0; i < 2; i++) { nx = nx && nx.nextElementSibling; if (nx && nx.__muCard) preDetail(nx.__muCard.data, false); }
            if (pv && pv.__muCard) preDetail(pv.__muCard.data, false);
        }, 650);
    }
    function preDetail(d, first) {
        if (!d || !d.id || preMode() === 'off') return;
        if (d.source && d.source !== 'tmdb' && d.source !== 'cub') return;
        var type = isTv(d) ? 'tv' : 'movie', key = type + '_' + d.id;
        if (PRE.det[key]) return;
        if (PRE.detN > 300) { PRE.det = {}; PRE.detN = 0; }
        PRE.det[key] = 1; PRE.detN++;
        try {
            if (d.backdrop_path) {
                preUrl(Lampa.Api.img(d.backdrop_path, 'w1280'), first);
                if (str('mu_bgmode') !== 'off') preUrl(Lampa.TMDB.image('t/p/' + str('mu_slide_q') + d.backdrop_path), first);
            }
        } catch (e) {}
        if (appleOn) getLogoData(type, d.id, function (data) { var u = logoUrl(data); if (u) preUrl(u, first); }, function () {});
        var src = Lampa.Api && Lampa.Api.sources && Lampa.Api.sources[d.source || 'tmdb'];
        if (src && typeof src.full === 'function') task(function (done) {
            var fin = false, t = setTimeout(end, 15000);
            function end() { if (fin) return; fin = true; clearTimeout(t); done(); }
            try { src.full({ id: d.id, method: type, card: d, source: d.source || 'tmdb' }, end, end); } catch (e2) { end(); }
        });
    }
    // кэш данных страницы фильма: повторное открытие и предзагруженные фильмы открываются без ожидания сети
    function patchFull(name) {
        var s = Lampa.Api && Lampa.Api.sources && Lampa.Api.sources[name];
        if (!s || s.__muFull || typeof s.full !== 'function') return; s.__muFull = true;
        var of = s.full;
        s.full = function (params, ok, err) {
            var k = null, id = params && (params.id || (params.card && params.card.id));
            if (id && typeof ok === 'function' && preMode() !== 'off' && on('mu_pre_full'))
                k = name + '_' + (params.method || (params.card && params.card.name ? 'tv' : 'movie')) + '_' + id + '_' + Lampa.Storage.get('language', '') + Lampa.Storage.get('tmdb_lang', '');
            if (k) {
                var h = PRE.full[k];
                if (h && Date.now() - h.t < 6e5) { try { var o = JSON.parse(h.s); setTimeout(function () { ok(o); }, 0); return; } catch (e) {} }
            }
            return of.call(this, params, function (data) {
                if (k && data) {
                    try {
                        var js = JSON.stringify(data); if (!PRE.full[k]) PRE.fullO.push(k); PRE.full[k] = { t: Date.now(), s: js };
                        while (PRE.fullO.length > (lite() ? 8 : 20)) delete PRE.full[PRE.fullO.shift()];
                    } catch (e2) {}
                }
                ok(data);
            }, err);
        };
    }
    function preWarm() {
        if (preMode() === 'off') return notify('Предзагрузка выключена');
        var n = 0; $('.card').each(function () { var c = this.__muCard; if (c) { preCard(c, false); n++; } });
        var f = $('.card.focus')[0]; if (f && f.__muCard) preDetail(f.__muCard.data, true);
        notify('Предзагрузка: карточек ' + n + ', в очереди ' + PRE.q.length + ', загружено ' + PRE.loaded);
    }
    function preInit() {
        window.addEventListener('keydown', function () { PRE.key = Date.now(); }, true);
        window.addEventListener('wheel', function () { PRE.key = Date.now(); }, true);
        try {
            var hosts = {};
            [Lampa.TMDB.image('t/p/w300/x.jpg'), Lampa.TMDB.api('movie/1')].forEach(function (x) {
                var m = /^(https?:)?\/\/[^\/]+/.exec(x); if (!m || hosts[m[0]]) return; hosts[m[0]] = 1;
                var l = document.createElement('link'); l.rel = 'preconnect'; l.href = m[0].indexOf('//') === 0 ? 'https:' + m[0] : m[0]; document.head.appendChild(l);
            });
        } catch (e) {}
        patchFull('tmdb'); patchFull('cub');
    }
    function logoApi(type, id) { return Lampa.TMDB.api(type + '/' + id + '/images?api_key=' + Lampa.TMDB.key() + '&language=' + Lampa.Storage.get('language')); }
    function logoUrl(d) {
        if (!d || !d.logos || !d.logos[0]) return null;
        var q = str('mu_imgq'), ps = Lampa.Storage.field('poster_size');
        var sz = q === 'low' ? 'w300' : q === 'medium' ? 'w500' : q === 'high' ? 'original' : ({ w200: 'w300', w300: 'w500', w500: 'original' }[ps] || 'w500');
        return Lampa.TMDB.image('/t/p/' + sz + d.logos[0].file_path);
    }
    function getLogoData(type, id, ok, fail) {
        var k = type + '_' + id + '_' + Lampa.Storage.get('language', ''), h = PRE.logo[k];
        if (h && Date.now() - h.t < 6e5) { ok(h.d); return; }
        if (PRE.logoP[k]) { PRE.logoP[k].push([ok, fail]); return; }
        PRE.logoP[k] = [[ok, fail]];
        $.get(logoApi(type, id), function (d) {
            var l = PRE.logoP[k], n = 0, x; delete PRE.logoP[k];
            for (x in PRE.logo) n++; if (n > 60) PRE.logo = {};
            PRE.logo[k] = { t: Date.now(), d: d };
            (l || []).forEach(function (p) { try { p[0](d); } catch (e) {} });
        }).fail(function () {
            var l = PRE.logoP[k]; delete PRE.logoP[k];
            (l || []).forEach(function (p) { try { if (p[1]) p[1](); } catch (e) {} });
        });
    }

    // ---------- карточка фильма (Apple TV) ----------
    function ico(p) { return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
    function btn(cls, svg, label) { return '<div class="full-start__button selector ' + cls + '">' + svg + '<span>' + label + '</span></div>'; }
    function addFullTemplates() {
        var I = {
            play: ico('<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z" fill="currentColor"/>'),
            book: ico('<path d="M6 3h12v18l-6-4-6 4z"/>'),
            react: ico('<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>'),
            bell: ico('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>'),
            more: ico('<circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/>'),
            dl: ico('<path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"/>'),
            tr: ico('<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>')
        };
        var rate = function (cls, label) { return '<div class="' + cls + ' hide"><span class="mu-ap__rl">' + label + '</span><div>0.0</div></div>'; };
        Lampa.Template.add('full_start_new',
            '<div class="full-start-new mu-apple"><div class="full-start-new__body">' +
            '<div class="full-start-new__left hide"><div class="full-start-new__poster"><img class="full-start-new__img full--poster" /></div></div>' +
            '<div class="full-start-new__right"><div class="mu-ap__left"><div class="mu-ap__logo"></div><div class="mu-ap__wrap">' +
            '<div class="full-start-new__title" style="display:none">{title}</div>' +
            '<div class="mu-ap__meta"><span class="mu-ap__net"></span><span class="mu-ap__mt"></span><div class="full-start__pg hide"></div></div>' +
            '<div class="mu-ap__ratings"><div class="mu-ap__tmdb hide"><span class="mu-ap__rl">TMDB</span><div>0.0</div></div>' + rate('rate--imdb', 'IMDb') + rate('rate--kp', 'KP') + '</div>' +
            '<div class="mu-ap__tag"></div>' +
            '<div class="mu-ap__dw"><div class="mu-ap__descr"></div></div><div class="mu-ap__info"></div><div class="mu-ap__status"></div></div>' +
            '<div class="full-start-new__head" style="display:none"></div><div class="full-start-new__details" style="display:none"></div>' +
            '<div class="full-start-new__buttons">' +
            btn('button--play', I.play, '#{title_watch}') + (on('mu_ap_b_book') ? btn('button--book', I.book, '#{settings_input_links}') : '') +
            (on('mu_ap_b_react') ? btn('button--reaction', I.react, '#{title_reactions}') : '') + btn('button--subscribe hide', I.bell, '#{title_subscribe}') +
            '<div class="full-start__button selector button--options">' + I.more + '</div></div></div>' +
            '<div class="mu-ap__right"><div class="full-start-new__reactions selector"><div>#{reactions_none}</div></div>' +
            '<div class="full-start-new__rate-line"><div class="full-start__status hide"></div></div><div class="rating--modss" style="display:none"></div></div>' +
            '</div></div><div class="hide buttons--container">' +
            '<div class="full-start__button view--torrent hide">' + I.dl + '<span>#{full_torrents}</span></div>' +
            '<div class="full-start__button selector view--trailer">' + I.tr + '<span>#{full_trailers}</span></div></div></div>');
        Lampa.Template.add('full_episode',
            '<div class="full-episode selector layer--visible"><div class="full-episode__img"><img /><div class="full-episode__time">{time}</div></div>' +
            '<div class="full-episode__body"><div class="full-episode__num">#{full_episode} {num}</div><div class="full-episode__name">{name}</div>' +
            '<div class="full-episode__overview">{overview}</div><div class="full-episode__date">{date}</div></div></div>');
    }

    function alive(act) { return act && !act.__muDead; }
    function onDestroy(act, fn) {
        var h = function (a) { if (a.type === 'destroy' && a.object && a.object.activity === act) { Lampa.Listener.remove('activity', h); fn(); } };
        Lampa.Listener.follow('activity', h);
    }
    function setOp(e, v, tr) { if (tr) e.style.transition = tr; e.style.setProperty('opacity', String(v), 'important'); }
    function whenBg(act, cb) {
        var $b = act.render().find('.full-start__background:not(.mu-ap__overlay)');
        if (!$b.length || $b.hasClass('mu-shown')) return cb();
        var n = 0, t = setInterval(function () {
            n++; if (!alive(act)) return clearInterval(t);
            if ($b.hasClass('loaded') || n > 30) { clearInterval(t); setTimeout(function () { if (alive(act)) { $b.addClass('mu-shown'); cb(); } }, 250); }
        }, 100);
    }

    // ---------- факты о фильме ----------
    function fmtDur(m) {
        var th = Lampa.Lang.translate('time_h').replace('.', ''), tm = Lampa.Lang.translate('time_m').replace('.', ''), h = Math.floor(m / 60), mm = m % 60;
        return h > 0 ? h + ' ' + th + (mm ? ' ' + mm + ' ' + tm : '') : mm + ' ' + tm;
    }
    function dayDiff(ds) {
        var p = String(ds || '').split('-'); if (p.length < 3) return null;
        var now = new Date(), a = Date.UTC(+p[0], +p[1] - 1, +p[2]), b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        return isNaN(a) ? null : Math.round((a - b) / 864e5);
    }
    function dateWords(ds, t) {
        var s = ds; try { s = Lampa.Utils.parseTime(ds).full || ds; } catch (e) {}
        var d = dayDiff(ds); if (d === null || d < 0) return s;
        return s + ' (' + (d === 0 ? t.today : d === 1 ? t.tomorrow : t.inn.replace('%n', d)) + ')';
    }
    // возрастной рейтинг: РФ → Украина → США
    function certOf(card) {
        var pref = ['RU', 'UA', 'US'], i, j, k, rd = card.release_dates && card.release_dates.results, cr = card.content_ratings && card.content_ratings.results;
        for (i = 0; i < pref.length; i++) {
            if (rd) for (j = 0; j < rd.length; j++) if (rd[j].iso_3166_1 === pref[i]) for (k = 0; k < (rd[j].release_dates || []).length; k++) if (rd[j].release_dates[k].certification) return rd[j].release_dates[k].certification;
            if (cr) for (j = 0; j < cr.length; j++) if (cr[j].iso_3166_1 === pref[i] && cr[j].rating) return cr[j].rating;
        }
        return '';
    }
    function statusName(card, t) {
        var st = card.status;
        if (card.name) return st === 'Ended' ? t.st_end : st === 'Canceled' ? t.st_canc : st === 'In Production' ? t.st_prod : (st === 'Planned' || st === 'Pilot') ? t.st_plan : st === 'Returning Series' ? t.st_ret : '';
        return (card.release_date && dayDiff(card.release_date) > 0) ? t.soon : '';
    }
    function infoHtml(card, t) {
        var o = [], y = (card.release_date || card.first_air_date || '').split('-')[0];
        if (y) o.push(esc(y));
        var rt = card.name ? (card.episode_run_time && card.episode_run_time[0]) : card.runtime;
        if (rt > 0) o.push(esc(fmtDur(rt)));
        if (card.name) { var ns = card.number_of_seasons || (Lampa.Utils.countSeasons ? Lampa.Utils.countSeasons(card) : 0); if (ns) o.push(ns + ' ' + t.seas); }
        var out = o.map(function (x) { return '<span>' + x + '</span>'; }).join('');
        if (rt > 0) { var e = new Date(Date.now() + rt * 60000); out += '<span class="mu-i-ends">' + t.ends + ' ' + pad(e.getHours()) + ':' + pad(e.getMinutes()) + '</span>'; }
        return out;
    }
    function statusHtml(card, t) {
        var txt = statusName(card, t); if (!txt) return '';
        var cls = card.status === 'Ended' || card.status === 'Canceled' ? ' mu-ap__dot--end' : (card.status === 'Returning Series' ? '' : ' mu-ap__dot--wait'), ne = card.next_episode_to_air;
        if (card.name) { if (ne && ne.air_date) txt += ' \u00b7 ' + t.next + ' S' + ne.season_number + ':E' + ne.episode_number + ' \u00b7 ' + dateWords(ne.air_date, t); }
        else txt += ' \u00b7 ' + dateWords(card.release_date, t);
        return '<span class="mu-ap__dot' + cls + '"></span><span>' + esc(txt) + '</span>';
    }
    function names(arr, n, key) {
        var r = []; (arr || []).slice(0, n).forEach(function (x) { var v = key ? x[key] : x; if (v) r.push(v); }); return r.join(', ');
    }
    function sheetRows(card, data, t) {
        var rows = [], tv = !!card.name, pr = (data && data.persons) || card.credits || {}, crew = pr.crew || [], cast = pr.cast || [];
        function add(l, v) { if (v) rows.push([l, v]); }
        var ot = card.original_title || card.original_name; if (ot && ot !== (card.title || card.name)) add(t.orig, ot);
        var ds = card.release_date || card.first_air_date; if (ds && ds.length > 3) { try { add(t.date, Lampa.Utils.parseTime(ds).full); } catch (e) { add(t.date, ds); } }
        var rt = tv ? (card.episode_run_time && card.episode_run_time[0]) : card.runtime; if (rt > 0) add(t.runtime, fmtDur(rt));
        add(t.age, certOf(card));
        var sn = statusName(card, t); if (sn) add(t.status, sn);
        if (tv && card.number_of_seasons) add(t.seasons, card.number_of_seasons + ' \u00b7 ' + (card.number_of_episodes || 0) + ' ' + t.ep);
        var le = card.last_episode_to_air; if (tv && le && le.air_date) add(t.last, 'S' + le.season_number + ':E' + le.episode_number + ' \u00b7 ' + le.air_date);
        var ne = card.next_episode_to_air; if (tv && ne && ne.air_date) add(t.next, 'S' + ne.season_number + ':E' + ne.episode_number + ' \u00b7 ' + dateWords(ne.air_date, t));
        var dirs = []; crew.forEach(function (p) { if (p.job === 'Director' && p.name && dirs.length < 3 && dirs.indexOf(p.name) < 0) dirs.push(p.name); });
        if (tv) add(t.cre, names(card.created_by, 3, 'name')); else add(t.dir, dirs.join(', '));
        add(t.cast, names(cast, 6, 'name'));
        add(t.gen, names(card.genres, 4, 'name'));
        add(t.ctr, (card.production_countries || []).slice(0, 3).map(function (c) { var k = 'country_' + String(c.iso_3166_1).toLowerCase(), v = Lampa.Lang.translate(k); return v !== k ? v : c.name; }).join(', '));
        add(t.lng, names(card.spoken_languages, 3, 'name') || names(card.spoken_languages, 3, 'english_name'));
        add(tv ? t.net : t.stu, names(tv ? card.networks : card.production_companies, 3, 'name'));
        if (card.budget > 0) add(t.bud, '$ ' + Lampa.Utils.numberWithSpaces(card.budget));
        if (card.revenue > 0) add(t.rev, '$ ' + Lampa.Utils.numberWithSpaces(card.revenue));
        if (card.belongs_to_collection && card.belongs_to_collection.name) add(t.col, card.belongs_to_collection.name);
        var va = parseFloat(card.vote_average); if (va > 0) add(t.rate, va.toFixed(1) + (card.vote_count ? ' (' + Lampa.Utils.numberWithSpaces(card.vote_count) + ' ' + t.votes + ')' : ''));
        return rows;
    }

    // ---------- окно «Подробнее» ----------
    function closeOverlay() { var o = $('.mu-ov'); if (!o.length) return; o.removeClass('show'); setTimeout(function () { Lampa.Controller.toggle('content'); }, 250); }
    function openOverlay() {
        var o = $('.mu-ov'); if (!o.length) return;
        var box = o.find('.mu-ov__content');
        if (!o.data('ctl')) {
            var sc = function (d) { box[0].scrollTop += d * Math.round(box.height() * 0.6); };
            Lampa.Controller.add('mu_descr', {
                toggle: function () { Lampa.Controller.collectionSet(o); Lampa.Controller.collectionFocus(box, o); },
                up: function () { sc(-1); }, down: function () { sc(1); }, left: function () {}, right: function () {},
                back: closeOverlay
            });
            box.on('hover:enter', closeOverlay);
            o.data('ctl', true);
        }
        setTimeout(function () { o.addClass('show'); }, 10);
        Lampa.Controller.toggle('mu_descr');
    }
    function buildSheet(card, data, t) {
        $('.mu-ov').remove();
        var text = card.overview || '', rows = sheetRows(card, data, t);
        if (!text && !rows.length) return;
        var h = '<div class="mu-ov"><div class="mu-ov__bg"></div><div class="mu-ov__content selector"><div class="mu-ov__logo"></div><div class="mu-ov__title">' + esc(card.title || card.name) + '</div>';
        if (card.tagline) h += '<div class="mu-ov__tag">' + esc(card.tagline) + '</div>';
        if (text) h += '<div class="mu-ov__text">' + esc(text) + '</div>';
        h += '<div class="mu-ov__grid">' + rows.map(function (r) { return '<div class="mu-ov__it"><div class="mu-ov__n">' + esc(r[0]) + '</div><div class="mu-ov__b">' + esc(r[1]) + '</div></div>'; }).join('') + '</div></div></div>';
        $('body').append(h);
    }

    function fillApple(act, $r, card, data) {
        var t = T();
        $r.addClass('mu-apple').toggleClass('mu-poster-high', Lampa.Storage.field('poster_size') === 'w500');
        var $bg = $r.find('.full-start__background');
        if ($bg.length && !$bg.next('.mu-ap__overlay').length) $bg.first().after('<div class="full-start__background loaded mu-ap__overlay"></div>');

        var parts = [card.name ? t.tv : t.movie];
        (card.genres || []).slice(0, 2).forEach(function (g) { parts.push(Lampa.Utils.capitalizeFirstLetter(g.name)); });
        $r.find('.mu-ap__mt').text(parts.join(' \u00b7 '));
        var net = (card.networks && card.networks[0]) || (card.production_companies && card.production_companies[0]);
        if (net && net.logo_path) $r.find('.mu-ap__net').html('<img src="' + Lampa.Api.img(net.logo_path, 'w200') + '" alt="">'); else $r.find('.mu-ap__net').remove();

        // возраст: если Lampa не заполнила сама
        var $pg = $r.find('.mu-ap__meta .full-start__pg'), cert = certOf(card);
        if ($pg.length && !$pg.text() && cert) $pg.text(cert).removeClass('hide');

        var va = parseFloat(card.vote_average);
        if (va > 0) $r.find('.mu-ap__tmdb').removeClass('hide').find('div').text(va.toFixed(1));
        if (on('mu_ap_tag') && card.tagline) $r.find('.mu-ap__tag').text(card.tagline); else $r.find('.mu-ap__tag').remove();

        var showDescr = on('mu_ap_descr'), overlayOn = showDescr && on('mu_ap_overlay'), $dw = $r.find('.mu-ap__dw');
        if (!showDescr) { $dw.remove(); $('.mu-ov').remove(); }
        $r.find('.mu-ap__descr').text(card.overview || (overlayOn ? t.more : ''));
        if (overlayOn) { buildSheet(card, data, t); $dw.off('hover:enter').on('hover:enter', openOverlay); } else { $dw.off('hover:enter'); $('.mu-ov').remove(); }

        if (on('mu_ap_facts')) $r.find('.mu-ap__info').html(infoHtml(card, t)); else $r.find('.mu-ap__info').remove();
        var sh = on('mu_ap_series') ? statusHtml(card, t) : '';
        if (sh) $r.find('.mu-ap__status').html(sh); else $r.find('.mu-ap__status').remove();

        whenBg(act, function () {
            if (!alive(act)) return;
            $r.find('.mu-ap__meta,.mu-ap__ratings,.mu-ap__tag,.mu-ap__info,.mu-ap__status').addClass('show');
            $dw.addClass('show'); if (overlayOn) { $dw.addClass('selector'); try { Lampa.Controller.collectionAppend($dw); } catch (e) {} }
        });

        // логотип фильма
        var type = card.name ? 'tv' : 'movie';
        getLogoData(type, card.id, function (d) {
            if (!alive(act)) return;
            var $l = $r.find('.mu-ap__logo'), $t = $r.find('.full-start-new__title'), url = logoUrl(d);
            if (url) {
                var im = new Image();
                im.onload = function () {
                    if (!alive(act)) return; $l.html('<img src="' + url + '" alt="" />');
                    whenBg(act, function () { if (alive(act)) $l.addClass('show'); });
                    $('.mu-ov__logo').html('<img src="' + url + '" alt="">').css('display', 'block'); $('.mu-ov__title').css('display', 'none');
                };
                im.src = url;
            } else { $t.show(); whenBg(act, function () { $l.addClass('show'); }); }
        }, function () { $r.find('.full-start-new__title').show(); $r.find('.mu-ap__logo').addClass('show'); });

        // затемнение фона при прокрутке вниз (одна общая плёнка на всю ширину)
        var wrap = $r.find('.mu-ap__left')[0];
        if (wrap && typeof IntersectionObserver !== 'undefined') {
            var io = new IntersectionObserver(function (es) { es.forEach(function (x) { $r.find('.mu-ap__overlay').toggleClass('mu-scrolled', !x.isIntersecting); }); }, { threshold: 0 });
            io.observe(wrap); onDestroy(act, function () { io.disconnect(); });
        }
    }

    // ---------- фон страницы: слайдшоу и трейлер ----------
    function hiresBackdrop(e, $r) {
        var q = str('mu_slide_q'), bg = $r.find('img.full-start__background'), m = e.data && (e.data.movie || e.data.tv) || (e.object && e.object.card), p = m && m.backdrop_path;
        if (!p || !bg.length) return;
        var url = Lampa.TMDB.image('t/p/' + q + p);
        bg[0].onerror = function () { this.onerror = null; this.src = './img/img_broken.svg'; };
        var im = new Image(); im.onload = function () { bg.attr('src', url); }; im.onerror = function () {}; im.src = url;
    }
    function slides(e, $r, act) {
        var m = e.data.movie || e.data.tv || (e.object && e.object.card); if (!m || !m.id) return;
        var type = (e.object && e.object.method === 'tv') || (m.name && !m.title) ? 'tv' : 'movie';
        var lang = Lampa.Storage.field('tmdb_lang') || 'uk', q = str('mu_slide_q'), ms = parseInt(str('mu_slide_time'), 10) || 8000;
        Lampa.Api.sources.tmdb.get(type + '/' + m.id + '/images?include_image_language=' + lang + ',xx,null,en', {}, function (res) {
            if (!res || !res.backdrops || !res.backdrops.length || !alive(act)) return;
            var clean = [], lg = [], oth = [];
            res.backdrops.forEach(function (b) { var l = b.iso_639_1; if (!l || l === 'xx' || l === 'null') clean.push(b); else if (l === lang) lg.push(b); else oth.push(b); });
            var list = clean; if (list.length < 3) list = list.concat(lg);
            if (list.length < 3) { oth.sort(function (a, b) { return (b.vote_average || 0) - (a.vote_average || 0); }); list = list.concat(oth); }
            list = list.slice(0, 12); if (list.length < 2) return;
            var idx = 0, dead = false;
            clearInterval(window.mu_slide_t);
            var tm = setInterval(function () {
                if (dead || !alive(act)) return clearInterval(tm);
                idx = (idx + 1) % list.length;
                var url = Lampa.TMDB.image('t/p/' + q + list[idx].file_path), $cur = $r.find('.full-start__background:not(.mu-ap__overlay)').last();
                if (!$cur.length) return;
                var im = new Image();
                im.onload = function () {
                    if (dead || !alive(act)) return;
                    var $n = $cur.clone(); $n.attr('src', url); setOp($n[0], 0, 'opacity 1.2s ease-in-out'); $cur.after($n);
                    void $n[0].offsetHeight; setOp($n[0], 1); setOp($cur[0], 0, 'opacity 1.2s ease-in-out');
                    setTimeout(function () { $cur.remove(); }, 1300);
                };
                im.onerror = function () {}; im.src = url;
            }, ms);
            window.mu_slide_t = tm; onDestroy(act, function () { dead = true; clearInterval(tm); });
        });
    }
    function pickVideo(d) {
        var v = d.videos || (d.movie && d.movie.videos) || (d.tv && d.tv.videos); if (!v || !v.results || !v.results.length) return null;
        var l = Lampa.Storage.field('tmdb_lang'), all = v.results.slice().sort(function (a, b) { return new Date(b.published_at) - new Date(a.published_at); });
        var c = all.filter(function (x) { return x.iso_639_1 == l; }).concat(all.filter(function (x) { return x.iso_639_1 == 'en' && l != 'en'; }));
        if (!c.length) return null;
        function f(re) { return c.filter(function (x) { return re.test(x.name || ''); })[0]; }
        return (f(/official trailer|офіційний трейлер|официальный трейлер/i) || f(/trailer|трейлер/i) || c[0]).key;
    }
    function loadYT(cb) {
        if (window.YT && window.YT.Player) return cb();
        if (!window.mu_yt) { window.mu_yt = true; Lampa.Utils.putScript(['https://www.youtube.com/iframe_api'], function () {}); }
        var t = setInterval(function () { if (window.YT && window.YT.Player) { clearInterval(t); cb(); } }, 150);
        setTimeout(function () { clearInterval(t); }, 15000);
    }
    function trailerBg(act, key) {
        var $r = act.render(), host = $('<div class="mu-trailer"><div class="mu-trailer__f"></div></div>'), player, dead = false, $ov = $r.find('.mu-ap__overlay');
        if ($ov.length) $ov.before(host); else $r.find('.activity__body').prepend(host);
        loadYT(function () {
            if (dead) return;
            player = new window.YT.Player(host.find('.mu-trailer__f')[0], {
                height: window.innerHeight * 2, width: window.innerWidth, videoId: key,
                playerVars: { controls: 0, showinfo: 0, autohide: 1, modestbranding: 1, autoplay: 1, disablekb: 1, fs: 0, enablejsapi: 1, playsinline: 1, rel: 0, mute: 1, iv_load_policy: 3 },
                events: {
                    onReady: function (ev) { try { ev.target.mute(); ev.target.playVideo(); } catch (x) {} },
                    onStateChange: function (s) {
                        if (s.data === window.YT.PlayerState.PLAYING) { host.addClass('on'); $r.addClass('mu-bg-off'); }
                        if (s.data === window.YT.PlayerState.ENDED) { try { player.seekTo(0); player.playVideo(); } catch (x) {} }
                    },
                    onError: function () { host.remove(); $r.removeClass('mu-bg-off'); }
                }
            });
        });
        onDestroy(act, function () { dead = true; try { if (player) player.destroy(); } catch (x) {} host.remove(); });
    }

    function onFull(e) {
        if (!on('mu_enabled')) return;
        if (e.type === 'start' && e.link && e.link.rows) {
            log('блоки страницы: ' + e.link.rows.join(', '));
            SECT.forEach(function (sec) { if (!on(sec.key)) sec.names.forEach(function (n) { var j = e.link.rows.indexOf(n); if (j > -1) e.link.rows.splice(j, 1); }); });
        }
        if (e.type === 'start' && appleOn && on('mu_ap_overlay') && on('mu_ap_descr') && e.link && e.link.rows) { var i = e.link.rows.indexOf('description'); if (i > -1) e.link.rows.splice(i, 1); }
        if (e.type !== 'complite') return;
        var act = e.object.activity, $r = act.render(), card = e.data && e.data.movie;
        act.__muDead = false; onDestroy(act, function () { act.__muDead = true; $('.mu-ov').remove(); });
        if (appleOn && card) { try { fillApple(act, $r, card, e.data); } catch (x) { log('apple error', x); } }
        var mode = str('mu_bgmode'); if (mode === 'off') return;
        try {
            hiresBackdrop(e, $r);
            if (mode === 'trailer' && TV && Lampa.Manifest && Lampa.Manifest.app_digital >= 220) { var k = pickVideo(e.data); if (k) return trailerBg(act, k); }
            slides(e, $r, act);
        } catch (x2) { log('background error', x2); }
    }

    // ---------- подсказки поиска ----------
    var SG = { scroll: null, els: [], last: null, tm: null, cache: {}, xhr: null, rid: 0, applying: false, q: '', src: null, iq: '', it: 0 };
    var SEARCH_SVG = '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';
    var SG_CSS = [
        '.search__history.hide{display:none!important}',
        '.search__suggests{margin-bottom:.6em;width:100%;box-sizing:border-box;position:relative}.search__suggests.hide{display:none!important}',
        '.search__suggests .scroll{padding-top:.2em!important;padding-bottom:.3em!important}',
        '.search__suggests .scroll__body{display:flex!important;flex-direction:row!important;align-items:center!important}',
        '.mu-sg{display:flex;align-items:center;box-sizing:border-box;background:rgba(221,221,221,.1);border:1px solid rgba(255,255,255,.14);border-radius:.35em;padding:.35em .85em;color:#fff;flex-shrink:0;white-space:nowrap;height:2.6em;margin-right:.6em;transform:none!important;width:calc((100vw - 4.8em)/4);min-width:13em;max-width:25em}',
        '@media screen and (max-width:1199px){.mu-sg{width:calc((100vw - 4.2em)/3);min-width:11em;max-width:22em}}',
        '@media screen and (max-width:768px){.mu-sg{width:calc((100vw - 2.6em)/2);min-width:9.5em;max-width:18em;padding:.3em .6em;height:2.3em}}',
        '.mu-sg__i{display:flex;width:1.15em;height:1.15em;margin-right:.5em;flex-shrink:0;opacity:.8}.mu-sg__i svg{width:100%;height:100%;fill:currentColor}',
        '.mu-sg__t{font-size:1.25em;line-height:1.2;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0;font-weight:500}',
        '.mu-sg.focus{background:#fff!important;color:#000!important;border-color:#fff!important}',
        '.mu-sg.focus .mu-sg__i{opacity:1}'
    ].join('');
    function sgNav() {
        if (typeof Navigator !== 'undefined' && typeof Navigator.move === 'function') return Navigator;
        if (window.Navigator && typeof window.Navigator.move === 'function') return window.Navigator;
        if (Lampa.Navigator && typeof Lampa.Navigator.move === 'function') return Lampa.Navigator; return null;
    }
    function sgHist(show) { var h = $('.search__body .search__history'); if (h.length) { if (show) h.removeClass('hide').css('display', ''); else h.addClass('hide').css('display', 'none'); } }
    function sgHistHidden() { var h = $('.search__body .search__history'); return h.length > 0 && (h.hasClass('hide') || h.css('display') === 'none'); }
    function sgHasHist() { var k = Lampa.Storage.get('search_history', '[]'); if (typeof k === 'string') { try { k = JSON.parse(k); } catch (e) { k = []; } } return Array.isArray(k) && k.length > 0; }
    function sgVisible() { var c = $('.search__body .search__suggests'); return c.length > 0 && !c.hasClass('hide') && SG.els.length > 0; }
    function sgReset() {
        if (!SG.scroll) return; if (typeof SG.scroll.reset === 'function') SG.scroll.reset();
        try { SG.scroll.render().find('.scroll__body').css('transform', 'translate3d(0,0,0)'); SG.scroll.render().scrollLeft(0); } catch (e) {}
    }
    function sgCreate() {
        if (SG.scroll) { SG.scroll.destroy(); SG.scroll = null; }
        SG.scroll = new Lampa.Scroll({ over: true, mask: false, horizontal: true });
        SG.scroll.onWheel = function (step) { if (Lampa.Controller.enabled().name === 'search_suggests') Lampa.Controller.enabled().controller[step > 0 ? 'right' : 'left'](); };
        var c = $('.search__body .search__suggests');
        if (!c.length) { c = $('<div class="search__suggests hide" data-area="suggests"></div>'); var s = $('.search__body .search__sources'); if (s.length) s.before(c); else $('.search__body').append(c); }
        c.empty().append(SG.scroll.render()); return c;
    }
    function sgClear() {
        if (SG.scroll) { SG.scroll.clear(); sgReset(); }
        $('.search__body .search__suggests').addClass('hide'); SG.els = []; SG.last = null;
    }
    function sgFetch(q, cb) {
        var n = q.trim().toLowerCase(), c = SG.cache[n];
        if (c && Date.now() - c.t < 900000) return cb(c.items);
        if (SG.xhr) { try { SG.xhr.abort(); } catch (e) {} SG.xhr = null; }
        var id = ++SG.rid;
        SG.xhr = $.ajax({ url: SUGGEST_API + '?q=' + encodeURIComponent(q.trim()) + '&limit=8', dataType: 'json', timeout: 8000,
            success: function (d) { var items = d && d.data ? d.data : []; if (Object.keys(SG.cache).length > 100) SG.cache = {}; SG.cache[n] = { items: items, t: Date.now() }; if (id === SG.rid) cb(items); },
            error: function (x, s) { if (s === 'abort' || id !== SG.rid) return; cb([]); }
        });
    }
    function sgTitle(it) { return (it.title_ru || it.title_en || it.original_title || '').trim(); }
    function sgRender(items) {
        if (!items || !items.length) return sgClear();
        var c = SG.scroll && $('.search__body .search__suggests').length ? $('.search__body .search__suggests') : sgCreate();
        SG.scroll.clear(); sgReset(); SG.els = []; SG.last = null;
        var seen = {}, list = [];
        for (var i = 0; i < items.length && list.length < 8; i++) { var t = sgTitle(items[i]); if (t && !seen[t.toLowerCase()]) { seen[t.toLowerCase()] = 1; list.push(items[i]); } }
        if (!list.length) return sgClear();
        list.forEach(function (item) {
            var $e = $('<div class="mu-sg selector"><div class="mu-sg__i"></div><div class="mu-sg__t"></div></div>');
            $e.find('.mu-sg__i').html(SEARCH_SVG); $e.find('.mu-sg__t').text(sgTitle(item));
            $e.on('hover:enter click', function () { sgApply(item); }).on('hover:focus', function (ev) {
                SG.last = ev.currentTarget || $e[0]; SG.scroll.render().find('.selector').removeClass('focus'); $(SG.last).addClass('focus'); SG.scroll.update($(SG.last), true);
            });
            SG.scroll.append($e); SG.els.push($e[0]);
        });
        c.removeClass('hide');
    }
    function sgApply(item) {
        var title = sgTitle(item); if (!title) return;
        SG.applying = true; sgClear(); sgHist(false);
        try {
            var k = Lampa.Storage.get('search_history', '[]'); if (typeof k === 'string') k = JSON.parse(k);
            if (Array.isArray(k)) { var i = k.indexOf(title); if (i !== -1) k.splice(i, 1); k.push(title); Lampa.Storage.set('search_history', k); }
        } catch (e) {}
        $('.search__input').toggleClass('filled', true).text(title);
        if (window.SimpleKeyboardInstances) {
            for (var n in window.SimpleKeyboardInstances) { var inst = window.SimpleKeyboardInstances[n]; if (!inst) continue;
                if (typeof inst.setInput === 'function') inst.setInput(title);
                if (inst.options && typeof inst.options.onChange === 'function') { try { inst.options.onChange(title); } catch (e2) {} } }
        }
        var si = $('.simple-keyboard-input'); if (si.length) si.val(title).trigger('input').trigger('change');
        if (typeof window.voiceResult === 'function') { try { window.voiceResult(title); } catch (e3) {} }
        if (SG.src && typeof SG.src.search === 'function') SG.src.search(title, true);
        if (SG.src && typeof SG.src.toggle === 'function') SG.src.toggle(true); else Lampa.Controller.toggle('keybord');
        setTimeout(function () { SG.applying = false; }, 1500);
    }
    function sgQuery(q) {
        if (!on('mu_suggest')) { sgClear(); sgHist(true); return; }
        if (SG.applying) return;
        q = (q || '').trim(); SG.q = q; clearTimeout(SG.tm);
        if (!q.length) { sgHist(true); sgClear(); return; }
        sgHist(false);
        if (q.length < (parseInt(str('mu_suggest_min'), 10) || 3)) return sgClear();
        SG.tm = setTimeout(function () { sgFetch(q, function (items) { if (SG.q === q) sgRender(items); }); }, 250);
    }
    function sgHookSources(src) {
        SG.src = src; if (!src) return;
        if (typeof src.search === 'function' && !src._muHooked) {
            src._muHooked = true; var os = src.search;
            src.search = function (query, imm) {
                var n = (query || '').toLowerCase().trim();
                if (!imm && SG.iq && n === SG.iq && Date.now() - SG.it < 6000) return;
                if (imm) { SG.iq = n; SG.it = Date.now(); } else if (n !== SG.iq) SG.iq = '';
                return os.apply(src, arguments);
            };
        }
        if (src.listener && !src.listener._muHooked) {
            src.listener._muHooked = true;
            src.listener.follow('create', function (d) {
                if (d && d.result && typeof d.result.search === 'function' && !d.result._muHooked) {
                    d.result._muHooked = true; var o = d.result.search;
                    d.result.search = function (v, imm) { if (imm && v && v.length >= 3) o.call(d.result, '  '); return o.apply(d.result, arguments); };
                }
            });
            src.listener.follow('search', function (d) { if (d && d.immediately) return sgClear(); sgQuery(d ? d.query : ''); });
        }
    }
    function sgToggle(focus) {
        if (!sgVisible() || !SG.scroll) return;
        Lampa.Controller.add('search_suggests', {
            toggle: function () {
                var rn = SG.scroll.render(); Lampa.Controller.collectionSet(rn);
                var items = rn.find('.selector:visible'); if (!items.length) return;
                var f = focus; if (!f || !items.is(f)) f = SG.last && items.is(SG.last) ? SG.last : items[0];
                Lampa.Controller.collectionFocus(f, rn); SG.scroll.update($(f), true);
            },
            update: function () {},
            gone: function () { if (SG.scroll) SG.scroll.render().find('.selector').removeClass('focus'); },
            up: function () { if (!sgHistHidden() && sgHasHist()) Lampa.Controller.toggle('search_history'); else Lampa.Controller.toggle('keybord'); },
            down: function () { if (SG.src && typeof SG.src.toggle === 'function') SG.src.toggle(true); else Lampa.Controller.toggle('search_sources'); },
            right: function () { sgStep('right', 'nextAll'); },
            left: function () { sgStep('left', 'prevAll'); },
            enter: function () {
                var t = SG.last || (SG.scroll ? SG.scroll.render().find('.selector.focus')[0] : null) || (SG.scroll ? SG.scroll.render().find('.selector')[0] : null);
                if (t) Lampa.Utils.trigger(t, 'hover:enter');
            },
            back: function () { Lampa.Controller.toggle('keybord'); }
        });
        Lampa.Controller.toggle('search_suggests');
    }
    function sgStep(dir, fn) {
        var nav = sgNav(); if (nav && nav.move(dir)) return;
        var cur = SG.last ? $(SG.last) : SG.scroll.render().find('.selector.focus').first();
        if (!cur.length) cur = SG.scroll.render().find('.selector')[dir === 'right' ? 'first' : 'last']();
        var nx = cur[fn]('.selector').first(); if (nx.length) { Lampa.Controller.collectionFocus(nx[0], SG.scroll.render()); SG.scroll.update(nx, true); }
    }
    function sgHookControllers() {
        if (!Lampa.Controller || Lampa.Controller._muHooked) return; Lampa.Controller._muHooked = true;
        var oa = Lampa.Controller.add;
        Lampa.Controller.add = function (name, o) {
            if (o && !o._muHooked && on('mu_suggest')) {
                if (name === 'search_sources') {
                    o._muHooked = true; var ou = o.up, ot = o.toggle;
                    o.up = function () { if (sgVisible()) return sgToggle(); if (sgHistHidden()) return Lampa.Controller.toggle('keybord'); if (ou) ou.apply(this, arguments); };
                    o.toggle = function (fromSearch) { if (!fromSearch && sgVisible() && Lampa.Controller.enabled().name === 'keybord') return sgToggle(); if (ot) ot.apply(this, arguments); };
                } else if (name === 'search_history') {
                    o._muHooked = true; var oth = o.toggle, od = o.down;
                    o.toggle = function () {
                        if (sgHistHidden()) { if (sgVisible()) return sgToggle(); if (SG.src && typeof SG.src.toggle === 'function') return SG.src.toggle(true); return Lampa.Controller.toggle('keybord'); }
                        if (oth) oth.apply(this, arguments);
                    };
                    o.down = function () { if (sgVisible()) return sgToggle(); if (od) od.apply(this, arguments); };
                } else if (name === 'keybord') {
                    o._muHooked = true; var okd = o.down;
                    o.down = function () { var nav = sgNav(); if ((!nav || !nav.canmove('down')) && sgVisible()) return sgToggle(); if (okd) okd.apply(this, arguments); };
                }
            }
            return oa.call(Lampa.Controller, name, o);
        };
    }
    function hookSourcesSafe(s) { try { sgHookSources(s); } catch (e) { log('suggest hook', e); } }
    function sgInit() {
        var s = document.createElement('style'); s.id = 'mu-sg-style'; s.textContent = SG_CSS; document.head.appendChild(s);
        sgHookControllers();
        $(document).on('keydown', function () { SG.applying = false; });
        $(document).on('input', '.simple-keyboard-input', function (e) { sgQuery($(e.target).val()); });
        if (Lampa.Search && Lampa.Search.listener) {
            Lampa.Search.listener.follow('open', function () { sgCreate(); sgHist(true); SG.iq = ''; SG.it = 0; SG.applying = false; });
            Lampa.Search.listener.follow('sources', function (e) { hookSourcesSafe(e.sources); });
            Lampa.Search.listener.follow('close', function () {
                sgClear(); clearTimeout(SG.tm); sgHist(true); if (SG.scroll) { SG.scroll.destroy(); SG.scroll = null; } SG.src = null; SG.iq = ''; SG.applying = false;
            });
        }
    }

    // ---------- настройки ----------
    var ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="3" width="14" height="18" rx="3" stroke="#fff" stroke-width="2"/><path d="M8.5 17h7" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
    function notify(t) { try { Lampa.Noty.show(t); } catch (e) {} }
    function refreshSettings() { setTimeout(function () { try { Lampa.Settings.update(); } catch (e) {} }, 100); }
    function applyPreset(name) {
        var p = preset(name); if (!p) return;
        Object.keys(p).forEach(function (k) { Lampa.Storage.set(k, p[k]); });
        Lampa.Storage.set('mu_preset', 'none'); apply(); notify('Стиль применён (часть опций — после перезапуска)'); refreshSettings();
    }
    function resetAll() { Object.keys(DEF).forEach(function (k) { Lampa.Storage.set(k, DEF[k]); }); apply(); notify('Настройки сброшены'); refreshSettings(); }

    function addSettings() {
        Lampa.SettingsApi.addComponent({ component: COMPONENT, name: 'custom', icon: ICON });
        function A(param, field, fn) { Lampa.SettingsApi.addParam({ component: COMPONENT, param: param, field: field, onChange: fn }); }
        function title(n) { A({ type: 'title' }, { name: n }); }
        function trig(k, n, d) { A({ name: k, type: 'trigger', default: DEF[k] }, { name: n, description: d }); }
        function sel(k, n, v, d) { A({ name: k, type: 'select', values: v, default: DEF[k] }, { name: n, description: d }); }
        function button(k, n, d, fn) { A({ name: k, type: 'button' }, { name: n, description: d }, fn); }
        var PCT = { 70: '70%', 85: '85%', 100: 'Обычный', 120: '120%', 150: '150%' };

        trig('mu_enabled', 'Минимализм', 'Выключи, чтобы вернуть стандартный вид (карточка фильма и метки — после перезапуска)');
        sel('mu_perf', 'Режим работы', { auto: 'Авто', lite: 'Лёгкий (старые ТВ)', full: 'Полный' }, 'Авто: на Samsung до 2022 года включается лёгкий режим');
        sel('mu_preset', 'Готовый стиль', { none: 'Выбрать…', minimal: 'Минимализм', oled: 'OLED чёрный', classic: 'Как в Lampa' }, 'Применяет набор настроек целиком');
        button('mu_reset', 'Сбросить настройки', 'Вернуть значения по умолчанию', resetAll);

        title('Общий вид');
        sel('mu_bg', 'Фон', { def: 'Как в Lampa', graphite: 'Графит', black: 'Чёрный' });
        sel('mu_accent', 'Цвет выделения', { def: 'Белый', blue: 'Синий', green: 'Зелёный', amber: 'Янтарный', red: 'Красный', violet: 'Фиолетовый' });
        sel('mu_radius', 'Скругление', { sharp: 'Без скругления', soft: 'Лёгкое', def: 'Как в Lampa', round: 'Сильное' });
        sel('mu_backdrop', 'Фоновая картинка', { def: 'Как в Lampa', dim: 'Приглушить', off: 'Убрать' });
        trig('mu_light', 'Тонкие заголовки');
        sel('mu_motion', 'Анимации', { auto: 'Авто', full: 'Полные', lite: 'Лёгкие', off: 'Выключены' }, 'Авто: на старых ТВ — лёгкие');
        sel('mu_imgq', 'Качество картинок TMDB', { def: 'Как в Lampa', low: 'Низкое', medium: 'Среднее', high: 'Высокое (тяжело для старых ТВ)' });

        title('Карточки');
        trig('mu_meta', 'Информация на постере', 'Название, рейтинг, качество и год прямо на постере (после перезапуска)');
        sel('mu_text', 'Название на постере', { always: 'Всегда', focus: 'При выборе' });
        trig('mu_m_rating', 'Рейтинг');
        trig('mu_m_quality', 'Качество (4K / HD / TS)');
        trig('mu_m_year', 'Год выпуска');
        trig('mu_m_genres', 'Жанры');
        trig('mu_m_episode', 'Номер последней серии', 'Дополнительный запрос на каждую карточку сериала');
        trig('mu_m_color', 'Цветные оценки');
        trig('mu_poster', 'Постер без текста', 'Подменяет постер на версию без надписей. Нагружает сеть, на старых ТВ лучше выключить');
        sel('mu_frame', 'Рамка выбранной', { def: 'Обычная', thin: 'Тонкая', none: 'Нет (только увеличение)' });
        sel('mu_scale', 'Увеличение выбранной', { none: 'Нет', s: 'Небольшое', m: 'Заметное' }, 'В лёгком режиме не используется');

        title('Предзагрузка');
        sel('mu_pre', 'Предзагрузка', { off: 'Выключена', smart: 'Умная', max: 'Максимальная' }, 'Картинки и данные грузятся в фоне заранее. Умная — для старых ТВ, максимальная — грузит всё подряд');
        trig('mu_pre_img', 'Постеры заранее', 'Все строки на странице, не только видимые');
        trig('mu_pre_full', 'Страница фильма заранее', 'Данные, логотип и фон выбранной карточки грузятся, пока ты на неё смотришь (в максимальном режиме — и соседних)');
        trig('mu_pre_idle', 'Не грузить при нажатиях', 'Пауза, пока листаешь пультом — ТВ не тормозит');
        sel('mu_pre_conn', 'Одновременных загрузок', { auto: 'Авто', '1': '1', '2': '2', '3': '3', '4': '4', '6': '6' }, 'Авто: 2 на старых ТВ, 4 на новых');
        button('mu_pre_now', 'Прогреть сейчас', 'Поставить в очередь все карточки на экране', preWarm);

        title('Страница фильма');
        sel('mu_full', 'Вид страницы', { def: 'Как в Lampa', apple: 'Apple TV (только ТВ)' }, 'Apple TV — после перезапуска');
        sel('mu_ap_align', 'Положение информации', { bottom: 'Снизу', center: 'По центру' });
        sel('mu_ap_h', 'Высота блока', { '70': 'Низкий', '80': 'Обычный', '90': 'Высокий' });
        sel('mu_ap_w', 'Ширина текста', { '30': 'Узкая', '36': 'Обычная', '46': 'Широкая' });
        sel('mu_ap_lines', 'Строк в описании', { '2': '2', '3': '3', '4': '4', '6': '6' });
        sel('mu_ap_dim', 'Затемнение фона', { soft: 'Слабое', normal: 'Обычное', strong: 'Сильное' });
        sel('mu_ap_logo', 'Размер логотипа', PCT);
        sel('mu_ap_text', 'Размер текста', PCT);

        title('Страница фильма: что показывать');
        trig('mu_ap_type', 'Тип и жанры', 'Строка «Фильм · Жанр · Жанр»');
        trig('mu_ap_net', 'Логотип студии или канала');
        trig('mu_ap_age', 'Возрастной рейтинг');
        trig('mu_ap_rate', 'Рейтинги', 'TMDB, а также IMDb и КП, если Lampa их загрузила');
        trig('mu_ap_tag', 'Слоган');
        trig('mu_ap_descr', 'Описание', 'Без описания окно «Подробнее» недоступно');
        trig('mu_ap_overlay', 'Окно «Подробнее»', 'Нажми на описание: режиссёр, актёры, студии, страны, бюджет, сборы и другое');
        trig('mu_ap_facts', 'Год, длительность, «закончится в»', 'Строка фактов под описанием');
        trig('mu_ap_series', 'Статус и следующая серия', 'Выходит или завершён, дата новой серии, «Скоро» для анонсов');

        title('Страница фильма: кнопки и блоки');
        sel('mu_btn', 'Подписи кнопок', { focus: 'При выборе', always: 'Всегда' });
        trig('mu_ap_b_book', 'Кнопка «Закладки»', 'После перезапуска');
        trig('mu_ap_b_react', 'Кнопка «Реакции»', 'После перезапуска');
        trig('mu_sec_persons', 'Блок «Актёры»', 'Открой страницу фильма заново');
        trig('mu_sec_episodes', 'Блок «Серии»');
        trig('mu_sec_recs', 'Блок «Рекомендации»');
        trig('mu_sec_similar', 'Блок «Похожие»');
        trig('mu_sec_collection', 'Блок «Коллекция»');
        trig('mu_rate', 'Рейтинги (обычная страница)');
        trig('mu_tagline', 'Слоган (обычная страница)');

        title('Окно «Подробнее»');
        sel('mu_ov_w', 'Ширина окна', { '50': 'Узкое', '66': 'Обычное', '80': 'Широкое' });
        sel('mu_ov_fs', 'Размер шрифта', { '90': 'Мельче', '100': 'Обычный', '115': 'Крупнее' });

        title('Фон страницы фильма');
        sel('mu_bgmode', 'Режим фона', { off: 'Статичный', slides: 'Слайдшоу', trailer: 'Трейлер без звука' }, 'Слайдшоу и трейлер заметно грузят старые ТВ');
        sel('mu_slide_time', 'Интервал слайдов', { '5000': '5 с', '8000': '8 с', '10000': '10 с', '15000': '15 с' });
        sel('mu_slide_q', 'Качество фона', { w780: 'Стандартное', w1280: 'Высокое', original: 'Оригинал' });

        title('Поиск');
        trig('mu_suggest', 'Подсказки поиска', 'Показывать варианты при вводе');
        sel('mu_suggest_min', 'Минимум символов', { '2': '2', '3': '3', '4': '4' });

        title('Меню и шапка');
        sel('mu_menu', 'Стиль меню', { def: 'Как в Lampa', min: 'Минимальный' });
        trig('mu_logo', 'Логотип'); trig('mu_clock', 'Часы'); trig('mu_head_dim', 'Приглушать иконки шапки');

        title('Данные');
        button('mu_clear', 'Очистить кэш', 'Качество, постеры, подсказки', function () {
            if (qCache) qCache.clear(); if (pCache) pCache.clear(); SG.cache = {}; PRE.full = {}; PRE.fullO = []; PRE.logo = {}; PRE.det = {}; PRE.detN = 0; PRE.seen = {}; PRE.seenN = 0; notify('Кэш очищен');
        });

        title('by Nimiksik');
        title('Telegram: clugg');
        title('Made with Claude');
    }

    // ---------- запуск ----------
    // при первом запуске v5 сбрасываем тяжёлые опции v4 на старых ТВ и чистим старый кэш
    function migrate() {
        var prev = Lampa.Storage.get('muv', '');
        if (prev === '6') return;
        Lampa.Storage.set('muv', '6');
        if (prev === '5') return;
        Lampa.Storage.set('mu_quality_cache', {}); Lampa.Storage.set('mu_poster_cache', {});
        if (LITE) { Lampa.Storage.set('mu_bgmode', 'off'); Lampa.Storage.set('mu_poster', false); Lampa.Storage.set('mu_scale', 'none'); Lampa.Storage.set('mu_motion', 'auto'); }
    }
    function start() {
        TV = !!(Lampa.Platform && Lampa.Platform.screen && Lampa.Platform.screen('tv'));
        LITE = detectLite();
        var fast = TV && !LITE;
        DEF = merge(BASE, { mu_enabled: true, mu_preset: 'none', mu_full: TV ? 'apple' : 'def', mu_bgmode: fast ? 'slides' : 'off', mu_pre: fast ? 'max' : 'smart', mu_imgq: fast ? 'medium' : 'def', mu_poster: !LITE, mu_scale: LITE ? 'none' : 's' });
        try { migrate(); } catch (em) { log('migrate', em); }
        appleOn = on('mu_enabled') && TV && str('mu_full') === 'apple';
        qCache = new Cache('muc_quality', 600, 864e5);
        pCache = new Cache('muc_poster', 800, 432e5);

        try { addSettings(); } catch (e) { log('settings', e); }
        Lampa.Storage.listener.follow('change', function (e) {
            if (!e || !e.name || String(e.name).indexOf('mu_') !== 0) return;
            if (e.name === 'mu_preset') { var v = str('mu_preset'); if (v !== 'none') applyPreset(v); return; }
            schedule();
        });
        try { patchImg(); } catch (e1) { log('img', e1); }
        try { preInit(); } catch (ei) { log('preload', ei); }
        if (appleOn) { try { addFullTemplates(); } catch (e2) { appleOn = false; log('templates', e2); } }
        try { addCardTemplate(); hookCards(); } catch (e3) { log('cards', e3); }
        Lampa.Listener.follow('full', onFull);
        try { sgInit(); } catch (e4) { log('suggest', e4); }
        try { var mq = window.matchMedia('(prefers-reduced-motion: reduce)'); if (mq.addEventListener) mq.addEventListener('change', schedule); } catch (e5) {}
        apply();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
