/*!
 * Minimal UI — Apple TV Edition (nimiksik.js) — reworked
 * Универсальный публичный плагин для Lampa (MSX / Smart TV / Web)
 */
(function () {
    'use strict';
    if (typeof Lampa === 'undefined' || window.plugin_nimiksik_atv) return;
    window.plugin_minimal_ui_v4 = window.plugin_minimal_ui_v5 = window.plugin_minimal_ui_v6 = window.plugin_nimiksik_atv = true;

    var STYLE_ID = 'mu-style', COMPONENT = 'minimal_ui';
    var QUALITY_API = [
        { url: 'https://apbugall.org', token: '8da1c9beda9545174264dc9f63a77d' },
        { url: 'https://apbugall.org', token: 'd317441359e505c343c2063edc97e7' }
    ];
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
        var save = debounce(function () { try { Lampa.Storage.set(key, { v: 7, d: d, o: o }); } catch (e) {} }, 4000);
        try { var s = Lampa.Storage.get(key, {}); if (s && s.v === 7) { d = s.d || {}; o = s.o || []; } } catch (e) {}
        this.get = function (k) {
            var e = d[k]; if (!e) return null;
            if (Date.now() - e.t > ttl) { delete d[k]; var i = o.indexOf(k); if (i > -1) o.splice(i, 1); save(); return null; }
            return e.v;
        };
        this.set = function (k, v) { if (!d[k]) { o.push(k); while (o.length > size) delete d[o.shift()]; } d[k] = { t: Date.now(), v: v }; save(); };
        this.clear = function () { d = {}; o = []; save(); };
    }
    var qCache, pCache;

    // ---------- автоопределение бережного режима ----------
    function detectLite() {
        var ua = navigator.userAgent || '';
        if (/Tizen[ \/]?[1-5](?:\.\d+)?/i.test(ua)) return true;
        var m = /Tizen[ \/]?(\d+)(?:\.(\d+))?/i.exec(ua);
        if (m) return parseFloat(m[1] + '.' + (m[2] || '0')) < 6.5;
        m = /Chrome\/(\d+)/.exec(ua);
        if (m) return parseInt(m[1], 10) < 85;
        return /Web0S|webOS|SMART-TV|NetCast/i.test(ua);
    }
    function lite() { var p = str('mu_perf'); return p === 'lite' || (p !== 'full' && LITE); }
    function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
    function motion() {
        var m = str('mu_motion');
        if (m !== 'full' && m !== 'lite' && m !== 'off') m = lite() ? 'lite' : 'full';
        return (m !== 'off' && reducedMotion()) ? 'off' : m;
    }

    // ---------- локализация ----------
    var I18N = {
        ru: { movie: 'Фильм', tv: 'Сериал', more: 'Подробнее', ends: 'Закончится в', seas: 'сез.', ep: 'эп.', st_ret: 'Выходит', st_end: 'Завершён', st_canc: 'Закрыт', st_prod: 'В производстве', st_plan: 'Анонсирован', soon: 'Скоро', next: 'Следующая серия', today: 'сегодня', tomorrow: 'завтра', inn: 'через %n дн.', orig: 'Оригинальное название', date: 'Дата выхода', runtime: 'Длительность', status: 'Статус', seasons: 'Сезоны', last: 'Последняя серия', dir: 'Режиссёр', cre: 'Создатели', cast: 'В ролях', ctr: 'Страны', lng: 'Языки', stu: 'Студии', net: 'Канал', bud: 'Бюджет', rev: 'Сборы', age: 'Возраст', col: 'Франшиза', rate: 'Оценка TMDB', votes: 'голосов', gen: 'Жанры', watch_now: 'Смотреть' },
        uk: { movie: 'Фільм', tv: 'Серіал', more: 'Докладніше', ends: 'Закінчиться о', seas: 'сез.', ep: 'еп.', st_ret: 'Виходить', st_end: 'Завершено', st_canc: 'Закрито', st_prod: 'У виробництві', st_plan: 'Анонсовано', soon: 'Скоро', next: 'Наступна серія', today: 'сьогодні', tomorrow: 'завтра', inn: 'через %n дн.', orig: 'Оригінальна назва', date: 'Дата виходу', runtime: 'Тривалість', status: 'Статус', seasons: 'Сезони', last: 'Остання серія', dir: 'Режисер', cre: 'Автори', cast: 'У ролях', ctr: 'Країни', lng: 'Мови', stu: 'Студії', net: 'Канал', bud: 'Бюджет', rev: 'Збори', age: 'Вік', col: 'Франшиза', rate: 'Оцінка TMDB', votes: 'голосів', gen: 'Жанри', watch_now: 'Дивитися' },
        en: { movie: 'Movie', tv: 'TV Series', more: 'Details', ends: 'Ends at', seas: 'seas.', ep: 'ep.', st_ret: 'Airing', st_end: 'Ended', st_canc: 'Canceled', st_prod: 'In production', st_plan: 'Announced', soon: 'Coming soon', next: 'Next episode', today: 'today', tomorrow: 'tomorrow', inn: 'in %n days', orig: 'Original title', date: 'Release date', runtime: 'Runtime', status: 'Status', seasons: 'Seasons', last: 'Last episode', dir: 'Director', cre: 'Created by', cast: 'Cast', ctr: 'Countries', lng: 'Languages', stu: 'Studios', net: 'Network', bud: 'Budget', rev: 'Box office', age: 'Rating', col: 'Franchise', rate: 'TMDB score', votes: 'votes', gen: 'Genres', watch_now: 'Watch' }
    };
    I18N.be = I18N.ru;
    function T() { return I18N[Lampa.Storage.get('language', 'ru')] || I18N.en; }

    // ---------- настройки по умолчанию ----------
    var BASE = {
        mu_perf: 'auto', mu_bg: 'tvos', mu_accent: 'white', mu_radius: 'tvos', mu_backdrop: 'hero', mu_light: false, mu_motion: 'auto', mu_imgq: 'def', mu_glass: 'auto',
        mu_meta: true, mu_text: 'focus', mu_m_rating: true, mu_m_quality: true, mu_m_year: true, mu_m_genres: false, mu_m_episode: false, mu_m_color: true,
        mu_frame: 'tvos', mu_scale: 's',
        mu_menu: 'tvos', mu_logo: false, mu_clock: true, mu_head_dim: true,
        mu_full: 'apple', mu_btn: 'always', mu_rate: true, mu_tagline: false,
        mu_ap_facts: true, mu_ap_series: true, mu_ap_tag: true, mu_ap_rate: true, mu_ap_overlay: true, mu_ap_logo: '100', mu_ap_text: '100',
        mu_ap_align: 'bottom', mu_ap_h: '82', mu_ap_w: '38', mu_ap_lines: '3', mu_ap_dim: 'normal',
        mu_ap_type: true, mu_ap_net: true, mu_ap_age: true, mu_ap_descr: true, mu_ap_cast_line: true, mu_ap_details: true,
        mu_ap_b_book: true, mu_ap_b_react: true,
        mu_sec_persons: true, mu_sec_episodes: true, mu_sec_recs: true, mu_sec_similar: true, mu_sec_collection: true,
        mu_ov_w: '66', mu_ov_fs: '100',
        mu_slide_time: '8000', mu_slide_q: 'w1280',
        mu_suggest: true, mu_suggest_min: '3'
    };
    function preset(name) {
        if (name === 'tvos') return merge(DEF, { mu_bg: 'tvos', mu_accent: 'white', mu_radius: 'tvos', mu_menu: 'tvos', mu_frame: 'tvos', mu_scale: 's', mu_glass: 'auto' });
        if (name === 'oled') return merge(DEF, { mu_bg: 'black', mu_accent: 'white', mu_radius: 'tvos', mu_backdrop: 'off', mu_frame: 'tvos', mu_glass: 'off' });
        if (name === 'lite_tv') return merge(DEF, { mu_perf: 'lite', mu_motion: 'off', mu_scale: 'none', mu_imgq: 'low', mu_poster: false, mu_bgmode: 'off', mu_slide_q: 'w780', mu_glass: 'off' });
        if (name === 'classic') return merge(BASE, {
            mu_bg: 'def', mu_accent: 'def', mu_radius: 'def', mu_backdrop: 'def', mu_light: false, mu_motion: 'full', mu_imgq: 'def', mu_glass: 'off',
            mu_meta: false, mu_text: 'always', mu_frame: 'def', mu_scale: 'none', mu_menu: 'def', mu_logo: true, mu_clock: true, mu_head_dim: false,
            mu_btn: 'always', mu_rate: true, mu_tagline: true, mu_poster: false, mu_bgmode: 'off', mu_ap_cast_line: true, mu_ap_details: true
        });
        return null;
    }

    var COLORS = { white: '#ffffff', blue: '#0a84ff', green: '#30d158', amber: '#ffd60a', red: '#ff453a', violet: '#bf5af2' };
    var BG = { tvos: ['#0b0c0e', '#23252b'], graphite: ['#121315', '#1c1d21'], black: ['#000000', '#0d0d0f'] };
    var RADIUS = {
        sharp: ['0em', '0em', '0em', '0em'],
        soft: ['.55em', '.5em', '.8em', '1.1em'],
        tvos: ['.85em', '999px', '1.35em', '1.8em'],
        round: ['1.15em', '999px', '1.5em', '2em']
    };
    var SCALE = { s: '1.045', m: '1.07' };
    var FOCUSABLE = ['.settings-folder', '.settings-param', '.selectbox-item', '.simple-button', '.full-start__button', '.head__action', '.modal__button'];
    var CONTROLS = ['.settings-folder', '.settings-param', '.selectbox-item', '.simple-button', '.full-start__button', '.modal__button', '.torrent-item', '.online-prestige'];
    var RVL = ['.mu-ap__logo', '.mu-ap__meta', '.mu-ap__ratings', '.mu-ap__tag', '.mu-ap__dw', '.mu-ap__info', '.mu-ap__status'];
    var P = 'body:not(.true--mobile) ';

    var MENU_TVOS_CSS = [
        '.menu__split{display:none!important}',
        '.menu__list{padding:.35em 0!important}',
        '.menu__item{border-radius:999px!important;margin-bottom:.2em!important;color:rgba(255,255,255,.84)!important}',
        '.menu__item.active{color:#fff!important;background:rgba(255,255,255,.1)!important}',
        '.menu__item.focus,.menu__item.hover{background:#ffffff!important;color:#0b0c0e!important}',
        '.menu__item.focus .menu__ico,.menu__item.hover .menu__ico{opacity:1!important;color:#0b0c0e!important}',
        '.menu__item.focus svg,.menu__item.hover svg,.menu__item.focus svg path,.menu__item.hover svg path{fill:#0b0c0e!important;stroke:#0b0c0e!important}'
    ].join('');

    var META_CSS = [
        '.card--mu .card__view{background:#181a1f;border-radius:var(--mu-r);overflow:hidden}',
        '.card--mu .card__view.mu-loaded{background:transparent}',
        '.card--mu .card__img{opacity:0;position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;border-radius:var(--mu-r)}',
        '.card--mu .card__img.mu-ready,body.light--version .card--mu .card__img{opacity:1}',
        '.card--mu .card__quality{display:none}',
        '.card--mu .card__marker{right:.45em;top:.45em;left:auto;bottom:auto}',
        '.card--mu .card__icons{top:2.2em}',
        '.card--mu.card--tv .card__type{display:none}',
        '.card--mu.card--tv .card__type.mu-ep{display:flex;box-sizing:border-box;left:.5em;top:.5em;padding:.3em .6em;border-radius:999px;color:#fff;background:rgba(15,17,22,.82);border:1px solid rgba(255,255,255,.16);font-size:.76em;font-weight:700;line-height:1;white-space:nowrap}',
        '.card--mu .card__metadata{position:absolute;left:0;top:0;right:0;bottom:0;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;padding:0 .7em .6em;color:#fff;border-radius:var(--mu-r);pointer-events:none;background:linear-gradient(to top,rgba(8,9,12,.92) 0%,rgba(8,9,12,.65) 26%,rgba(8,9,12,.16) 46%,rgba(8,9,12,0) 65%)}',
        '.card--mu .card__metadata>*{flex-shrink:0}',
        '.card--wide .card__metadata{background:linear-gradient(to top,rgba(8,9,12,.88) 0%,rgba(8,9,12,0) 55%);z-index:1}',
        '.metadata__genres{font-size:.78em;font-weight:600;opacity:.82;margin-bottom:.22em}',
        '.metadata__title{font-size:1.08em;font-weight:700;line-height:1.18;letter-spacing:-.01em;max-height:2.36em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
        '.metadata__bottom{margin-top:.35em;display:flex;align-items:center;justify-content:space-between;font-size:.86em;font-weight:700;line-height:1.1}',
        '.metadata__bottom>div{display:flex;align-items:center}',
        '.metadata__rating{margin-right:.5em;color:#ffd60a}',
        '.metadata__rating:before{content:"\\2605\\00a0"}',
        '.rating-excellent{color:#30d158}.rating-good{color:#64d2ff}.rating-average{color:#ffd60a}.rating-poor{color:#ff9f0a}.rating-terrible{color:#ff453a}',
        '.metadata__quality{margin-right:.5em;padding:.12em .4em;border-radius:.32em;background:rgba(255,255,255,.14);font-size:.82em;letter-spacing:.03em;text-transform:uppercase}',
        '.mu-q-4k{color:#30d158}.mu-q-hd{color:#64d2ff}.mu-q-ts{color:#ff453a}',
        '.mu-nocolor{color:#fff!important}',
        '.metadata__year{opacity:.78;font-weight:600}',
        '.items-line__title{font-size:1.25em!important;font-weight:700!important;letter-spacing:-.01em!important}'
    ].join('');

    // «жидкое стекло» — только для сильных устройств, отключается на lite
    var GLASS_CSS = [
        '.mu-glass .head,.mu-glass .menu,.mu-glass .settings__content,.mu-glass .selectbox__content,.mu-glass .modal__content{',
        '-webkit-backdrop-filter:blur(28px) saturate(180%);backdrop-filter:blur(28px) saturate(180%);',
        'background-color:rgba(28,29,33,.55)!important;border:1px solid rgba(255,255,255,.14)!important}',
        '.mu-glass .full-start__button{background:rgba(255,255,255,.14)!important;-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%)}',
        '.mu-glass .full-start__button.button--play{background:rgba(255,255,255,.92)!important}'
    ].join('');

    var APPLE_CSS = [
        '.mu-apple .full-start-new__body{height:var(--mu-ap-h,82vh)}',
        '.mu-apple .full-start-new__right{display:flex;align-items:var(--mu-ap-al,flex-end)}',
        '.mu-apple .full-start-new__title{font-size:2.5em;font-weight:800;line-height:1.12;letter-spacing:-.02em;margin-bottom:.4em}',
        '.mu-ap__logo{margin-bottom:.6em}',
        '.mu-ap__logo img{display:block;max-width:calc(32vw*var(--mu-logo,1));max-height:calc(150px*var(--mu-logo,1));width:auto;height:auto;object-fit:contain;object-position:left center}',
        '.mu-ap__wrap{font-size:calc(100%*var(--mu-text,1))}',
        '.mu-ap__meta{display:flex;align-items:center;color:rgba(255,255,255,.92);font-size:1.02em;font-weight:600;margin-bottom:.5em;line-height:1}',
        '.mu-ap__net{display:inline-flex;align-items:center;margin-right:.85em}',
        '.mu-ap__net img{display:block;max-height:1em;width:auto;-webkit-filter:brightness(0) invert(1);filter:brightness(0) invert(1)}',
        '.mu-ap__meta .full-start__pg{margin:0 0 0 .7em;padding:.2em .48em;font-size:.8em;font-weight:700;border:1.5px solid rgba(255,255,255,.55);border-radius:.3em;line-height:1}',
        '.mu-ap__ratings{display:flex;align-items:center;margin-bottom:.5em}',
        '.mu-ap__ratings>div{display:flex;align-items:center;margin-right:1em;font-size:1.06em;font-weight:700}',
        '.mu-ap__rl{margin-right:.4em;padding:.14em .4em;border-radius:.3em;background:rgba(255,255,255,.14);font-size:.72em;font-weight:700;letter-spacing:.03em;opacity:.9}',
        '.mu-ap__tag{color:rgba(255,255,255,.85);font-style:italic;font-size:1em;line-height:1.35;margin-bottom:.45em;max-width:calc(var(--mu-w,38vw)*var(--mu-text,1))}',
        '.mu-ap__dw{background:transparent;padding:.25em .5em;margin:0 0 .42em -.5em;border-radius:.7em;width:-webkit-fit-content;width:fit-content}',
        '.mu-ap__dw.focus{background:rgba(255,255,255,.2)}',
        '.mu-ap__descr{color:rgba(255,255,255,.84);font-size:.98em;line-height:1.45;max-width:calc(var(--mu-w,38vw)*var(--mu-text,1));display:-webkit-box;-webkit-line-clamp:var(--mu-lines,3);-webkit-box-orient:vertical;overflow:hidden}',
        '.focus .mu-ap__descr{color:#fff}',
        '.mu-ap__info{display:flex;flex-wrap:wrap;align-items:center;color:rgba(255,255,255,.88);font-size:.98em;font-weight:600;line-height:1.38;margin-bottom:.4em}',
        '.mu-ap__info>span{margin-right:1em;white-space:nowrap}',
        '.mu-ap__info .mu-i-ends{opacity:.72}',
        '.mu-ap__status{display:flex;align-items:center;color:rgba(255,255,255,.94);font-size:.98em;font-weight:600;line-height:1.3;margin-bottom:.7em}',
        '.mu-ap__dot{width:.56em;height:.56em;border-radius:50%;background:#30d158;margin-right:.5em;flex-shrink:0}',
        '.mu-ap__dot--end{background:#8e8e93}.mu-ap__dot--wait{background:#ffd60a}',
        '.mu-apple .full-start-new__buttons{display:flex;align-items:center;margin-top:.2em}',
        '.mu-apple .full-start__button{height:2.85em!important;border-radius:999px!important;padding:0 1.4em!important;margin-right:.65em!important;background:rgba(255,255,255,.16)!important;border:1px solid rgba(255,255,255,.14)!important;color:#fff!important;font-weight:700!important}',
        '.mu-apple .full-start__button.button--play{background:rgba(255,255,255,.92)!important;color:#0b0c0e!important}',
        '.mu-apple .full-start__button.button--play svg,.mu-apple .full-start__button.button--play svg path{stroke:#0b0c0e!important}',
        '.mu-apple .full-start__button.focus,.mu-apple .full-start__button.hover{background:#ffffff!important;color:#0b0c0e!important}',
        '.mu-apple .full-start__button.focus svg,.mu-apple .full-start__button.hover svg,.mu-apple .full-start__button.focus svg path,.mu-apple .full-start__button.hover svg path{stroke:#0b0c0e!important}',
        '.mu-ap__left{flex-grow:1}.mu-ap__right{display:flex;align-items:flex-end;flex-direction:column;justify-content:flex-end;flex-shrink:0;position:relative;max-width:26vw}',
        '.mu-ap__cast-line{margin-top:.7em;text-align:right;font-size:.9em;line-height:1.38;color:rgba(255,255,255,.78)}',
        '.mu-ap__cast-line b{color:rgba(255,255,255,.52);font-weight:600;margin-right:.35em}',
        '.mu-apple .full-start-new__reactions{margin:0;display:flex;flex-direction:column-reverse;align-items:flex-end}',
        '.mu-apple .full-start-new__reactions:not(.focus)>div:not(:first-child){display:none}',
        '.mu-apple .full-start-new__reactions.focus>div{margin-top:.5em}',
        '.mu-apple .full-start-new__reactions>div:first-child .reaction{display:flex!important;align-items:center!important;background-color:transparent!important}',
        '.mu-apple .full-start-new__reactions>div:first-child .reaction__icon{background-color:rgba(255,255,255,.16)!important;border-radius:5em;padding:.5em;width:2.5em!important;height:2.5em!important}',
        '.mu-apple .full-start-new__rate-line{margin:0;height:0;overflow:hidden;opacity:0;pointer-events:none}',
        '.mu-apple .full-start__status{display:none}',
        '.mu-apple .full-start__background{height:calc(100% + 6em);left:0!important;width:100%!important;opacity:0!important;animation:none!important;transform:none!important}',
        '.mu-apple .full-start__background.loaded{opacity:1!important}',
        'body:not(.menu--open) .mu-apple .full-start__background{-webkit-mask-image:none;mask-image:none}',
        '.mu-ap__overlay:after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;background:#0b0c0e;opacity:0}',
        '.mu-apple .full-episode--small{width:19em!important;height:auto!important;margin-right:1.4em!important;background:none!important;display:flex!important;flex-direction:column!important}',
        '.mu-apple .full-episode__img{padding-bottom:56.25%!important;border-radius:.8em!important;margin-bottom:.75em!important;background:rgba(255,255,255,.06)!important;position:relative!important;overflow:hidden!important}',
        '.mu-apple .full-episode.focus .full-episode__img{box-shadow:0 0 0 .16em #fff!important}',
        '.mu-apple .full-episode__img img{border-radius:.8em!important;object-fit:cover!important}',
        '.mu-apple .full-episode--next .full-episode__img:after{border:none!important}',
        '.mu-apple .full-episode__time{position:absolute;bottom:.7em;left:.7em;background:rgba(0,0,0,.72);padding:.2em .52em;border-radius:999px;font-size:.8em;font-weight:700;color:#fff;z-index:2}',
        '.mu-apple .full-episode__time:empty{display:none}',
        '.mu-apple .full-episode__body{position:static!important;display:flex!important;flex-direction:column!important;background:none!important;padding:0!important;opacity:.78}',
        '.mu-apple .full-episode.focus .full-episode__body{opacity:1}',
        '.mu-apple .full-episode__num{font-size:.82em!important;font-weight:700!important;color:rgba(255,255,255,.58)!important;margin-bottom:.18em!important}',
        '.mu-apple .full-episode__name{font-size:1.05em!important;font-weight:700!important;color:#fff!important;margin-bottom:.35em!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}',
        '.mu-apple .full-episode__overview{font-size:.88em!important;line-height:1.38!important;color:rgba(255,255,255,.68)!important;display:-webkit-box!important;-webkit-line-clamp:2!important;-webkit-box-orient:vertical!important;overflow:hidden!important;height:2.7em!important;margin-bottom:.5em!important}',
        '.mu-apple .full-episode__date{font-size:.82em!important;color:rgba(255,255,255,.5)!important}',
        '.mu-apple .full-episode__viewed{top:.7em!important;right:.7em!important;background:rgba(0,0,0,.6)!important;border-radius:50%!important;padding:.28em!important}',
        '.mu-apple .full-person{display:flex!important;flex-direction:column!important;align-items:center!important;width:10em!important;background:none!important;animation:none!important}',
        '.mu-apple .full-person__photo{width:8.6em!important;height:8.6em!important;margin:0 0 .4em!important;border-radius:50%!important;overflow:hidden!important;background:rgba(255,255,255,.08)!important;flex-shrink:0!important}',
        '.mu-apple .full-person.focus .full-person__photo{box-shadow:0 0 0 .16em #fff!important}',
        '.mu-apple .full-person__photo img{width:100%!important;height:100%!important;object-fit:cover!important;border-radius:50%!important}',
        '.mu-apple.mu-poster-high .full-person__photo img{object-position:center calc(50% + 20px)!important}',
        '.mu-apple .full-person__photo img[src*="actor.svg"],.mu-apple .full-person__photo img[src*="img_broken.svg"]{object-position:center!important}',
        '.mu-apple .full-person__body{display:flex!important;flex-direction:column!important;align-items:center!important;text-align:center!important;width:100%!important}',
        '.mu-apple .full-person__name,.mu-apple .full-person__role{width:100%;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}',
        '.mu-apple .full-person__name{font-size:1em!important;font-weight:700!important;color:#fff!important}',
        '.mu-apple .full-person__role{font-size:.86em!important;color:rgba(255,255,255,.62)!important}',
        '.mu-apple .full-person.focus .full-person__role{color:#fff!important}',
        '.mu-ov{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;display:flex;align-items:center;justify-content:center;opacity:0;visibility:hidden;pointer-events:none}',
        '.mu-ov.show{opacity:1;visibility:visible;pointer-events:all}',
        '.mu-ov__bg{position:absolute;top:0;left:0;right:0;bottom:0;background:rgba(11,12,14,.96)}',
        '.mu-ov__content{position:relative;z-index:1;width:var(--mu-ov-w,66vw);max-height:86vh;overflow-y:auto;outline:none;font-size:var(--mu-ov-fs,100%)}',
        '.mu-ov__logo{text-align:center;margin-bottom:1em;display:none}.mu-ov__logo img{max-width:40vw;max-height:140px;object-fit:contain}',
        '.mu-ov__title{font-size:2em;font-weight:800;margin-bottom:.3em}',
        '.mu-ov__tag{font-size:1.15em;font-style:italic;color:rgba(255,255,255,.8);margin-bottom:.8em}',
        '.mu-ov__text{font-size:1.18em;line-height:1.55;color:rgba(255,255,255,.92);white-space:pre-wrap;margin-bottom:1.4em}',
        '.mu-ov__grid{display:flex;flex-wrap:wrap}',
        '.mu-ov__it{width:33.333%;box-sizing:border-box;padding:0 1.2em 1.2em 0}',
        '.mu-ov__n{font-size:.92em;color:rgba(255,255,255,.56);margin-bottom:.25em}',
        '.mu-ov__b{font-size:1.08em;line-height:1.35;color:#fff}'
    ].join('');

    var TRAILER_CSS = [
        '.mu-trailer{position:fixed;top:0;left:0;width:100%;height:100%;z-index:0;opacity:0;background:#000;overflow:hidden;display:flex;align-items:center;justify-content:center}',
        '.mu-trailer.on{opacity:1}',
        '.mu-trailer iframe{border:0;width:100%;height:100%;flex-shrink:0;pointer-events:none}',
        '.mu-bg-off .full-start__background:not(.mu-ap__overlay){opacity:0!important}'
    ].join('');

    // ---------- генерация CSS ----------
    function each(list, extra) { return list.map(function (s) { return s + extra; }).join(','); }
    function foc(list, extra, pre) { pre = pre || ''; var r = []; list.forEach(function (s) { r.push(pre + s + '.focus' + extra, pre + s + '.hover' + extra); }); return r.join(','); }
    function fsel(root, inner) { return P + root + '.focus ' + inner + ',' + P + root + '.hover ' + inner; }

    var DIM = { soft: [.65, .38, .08, .55], normal: [.84, .54, .14, .74], strong: [.94, .72, .3, .9] };
    function overlayCss(d) {
        return '.mu-ap__overlay{background:linear-gradient(to right,rgba(11,12,14,' + d[0] + ') 0%,rgba(11,12,14,' + d[1] + ') 30%,rgba(11,12,14,' + d[2] + ') 55%,rgba(11,12,14,0) 72%),linear-gradient(to top,rgba(11,12,14,' + (d[0] - .06).toFixed(2) + ') 0%,rgba(11,12,14,0) 40%)}' +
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
        var css = [], acc = COLORS[str('mu_accent')] || '#ffffff', rad = RADIUS[str('mu_radius')] || RADIUS.tvos;
        var mo = motion(), fx = mo === 'full', tr = mo !== 'off';
        var meta = on('mu_meta'), textMode = str('mu_text'), menuMode = str('mu_menu');

        css.push(':root{--mu-logo:' + ((parseInt(str('mu_ap_logo'), 10) || 100) / 100) + ';--mu-text:' + ((parseInt(str('mu_ap_text'), 10) || 100) / 100) +
            ';--mu-r:' + rad[0] + ';--mu-ap-h:' + (parseInt(str('mu_ap_h'), 10) || 82) + 'vh;--mu-ap-al:' + (str('mu_ap_align') === 'center' ? 'center' : 'flex-end') +
            ';--mu-w:' + (parseInt(str('mu_ap_w'), 10) || 38) + 'vw;--mu-lines:' + (parseInt(str('mu_ap_lines'), 10) || 3) +
            ';--mu-ov-w:' + (parseInt(str('mu_ov_w'), 10) || 66) + 'vw;--mu-ov-fs:' + (parseInt(str('mu_ov_fs'), 10) || 100) + '%}');

        var bg = BG[str('mu_bg')];
        if (bg) css.push('html,body{background:' + bg
