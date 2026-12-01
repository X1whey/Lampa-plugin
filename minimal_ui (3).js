/*!
 * Minimal UI v5.1 — единый плагин для Lampa
 * Объединяет: Minimal UI (стили) + Obsidian (метки на постере) + Applecation (карточка фильма)
 * + Cardify (слайдшоу/трейлер на фоне) + Search Suggest (подсказки поиска).
 * ES5, без MutationObserver; каждый модуль отключается в Настройки → Минимализм.
 * Перед установкой удали исходные плагины (obsidian, minimal, appleTV, cardify, suggest) — иначе будут конфликты.
 */
(function () {
    'use strict';
    if (typeof Lampa === 'undefined' || window.plugin_minimal_ui_v4 || window.plugin_minimal_ui_v5) return;
    window.plugin_minimal_ui_v4 = window.plugin_minimal_ui_v5 = true;

    var STYLE_ID = 'mu-style', COMPONENT = 'minimal_ui';
    // сторонние сервисы из исходных плагинов (ключи принадлежат авторам Obsidian, могут быть ограничены)
    var QUALITY_API = [{ url: 'https://apbugall.org', token: '8da1c9beda9545174264dc9f63a77d' },
        { url: 'https://apbugall.org', token: 'd317441359e505c343c2063edc97e7' }];
    var SUGGEST_API = 'https://kinoapi.lampac.dev/api/v1/search/suggest';
    var TV = false, appleOn = false, DEF = {};

    // ---------- утилиты ----------
    function merge(a, b) { var r = {}, k; for (k in a) if (a.hasOwnProperty(k)) r[k] = a[k]; for (k in b) if (b.hasOwnProperty(k)) r[k] = b[k]; return r; }
    function pick(a) { return a && a.length ? a[Math.floor(Math.random() * a.length)] : null; }
    function debounce(fn, ms) { var t; return function () { var c = this, a = arguments; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; }
    function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
    function get(k) { var v = Lampa.Storage.get(k, DEF[k]); return (v === undefined || v === null || v === '') ? DEF[k] : v; }
    function str(k) { return String(get(k)); }
    function on(k) { var v = get(k); return v === true || v === 'true'; }
    function log(m, e) { try { console.log('MinimalUI', m, e || ''); } catch (x) {} }

    function Cache(key, size, ttl) {
        var d = {}, o = [];
        var save = debounce(function () { try { Lampa.Storage.set(key, { v: 3, d: d, o: o }, true); } catch (e) {} }, 2000);
        try { var s = Lampa.Storage.get(key, {}); if (s && s.v === 3) { d = s.d || {}; o = s.o || []; } } catch (e) {}
        this.get = function (k) {
            var e = d[k]; if (!e) return null;
            if (Date.now() - e.t > ttl) { delete d[k]; var i = o.indexOf(k); if (i > -1) o.splice(i, 1); save(); return null; }
            return e.v;
        };
        this.set = function (k, v) { if (!d[k]) { o.push(k); while (o.length > size) delete d[o.shift()]; } d[k] = { t: Date.now(), v: v }; save(); };
        this.clear = function () { d = {}; o = []; save(); };
    }
    var qCache, pCache;

    // ---------- значения по умолчанию и пресеты ----------
    var BASE = {
        mu_bg: 'graphite', mu_accent: 'def', mu_radius: 'soft', mu_backdrop: 'dim', mu_light: true, mu_motion: 'full',
        mu_style: 'overlay', mu_text: 'always', mu_delay: '120', mu_anim: 'rise', mu_size: 'def', mu_align: 'def',
        mu_vote: 'focus', mu_votestyle: 'pill', mu_labels: 'focus', mu_badges: 'pill', mu_marks: 'always', mu_marker: 'always',
        mu_frame: 'thin', mu_scale: 's', mu_glow: true, mu_holder: true,
        mu_menu: 'min', mu_logo: false, mu_clock: true, mu_head_dim: true,
        mu_full: 'def', mu_descr: 'def', mu_btn: 'focus', mu_btnstyle: 'def', mu_rate: true, mu_tagline: false,
        // Obsidian
        mu_meta: true, mu_m_quality: true, mu_m_rating: true, mu_m_genres: true, mu_m_year: true, mu_m_episode: true, mu_m_color: true,
        mu_poster: true, mu_noir: false, mu_noir_badges: false, mu_imgq: 'def',
        // Applecation + Cardify
        mu_bgmode: 'off', mu_slide_time: '8000', mu_slide_q: 'w1280',
        mu_ap_logo: '100', mu_ap_text: '100', mu_ap_overlay: true, mu_ap_badges: true, mu_ap_ratings: false,
        // Suggest
        mu_suggest: true, mu_suggest_min: '3', mu_suggest_max: '8',
        // v5
        mu_perf: false, mu_font: 'def', mu_cardw: 'def', mu_gap: 'def', mu_dim: false, mu_glowacc: false, mu_shine: false,
        mu_glass: false, mu_rowbar: false, mu_progress: 'accent', mu_player: true, mu_torrent: true, mu_vignette: false,
        mu_night: 'off', mu_nightlvl: '25', mu_m_progress: true, mu_m_new: true, mu_m_top: false, mu_scrim: 'def',
        mu_kenburns: false, mu_slide_fade: '1500', mu_ap_lines: '4', mu_ap_crew: true, mu_ap_end: true, mu_ap_next: true, mu_ap_orig: false
    };
    function preset(name) {
        if (name === 'minimal') return merge(DEF, {});
        if (name === 'cinema') return merge(DEF, { mu_full: 'cinema', mu_descr: 'clamp', mu_btnstyle: 'glass', mu_radius: 'round', mu_text: 'always' });
        if (name === 'oled') return merge(DEF, { mu_bg: 'black', mu_radius: 'sharp', mu_backdrop: 'off', mu_frame: 'none', mu_glow: false });
        if (name === 'neon') return merge(DEF, { mu_bg: 'black', mu_accent: 'cyan', mu_glowacc: true, mu_shine: true, mu_rowbar: true, mu_frame: 'thin', mu_scale: 'm' });
        if (name === 'glass') return merge(DEF, { mu_bg: 'navy', mu_accent: 'def', mu_glass: true, mu_radius: 'round', mu_btnstyle: 'glass', mu_vignette: true, mu_kenburns: true });
        if (name === 'fast') return merge(DEF, { mu_perf: true, mu_bgmode: 'off', mu_imgq: 'low', mu_glow: false, mu_m_quality: false });
        if (name === 'classic') return merge(DEF, {
            mu_progress: 'def', mu_player: false, mu_torrent: false, mu_m_progress: false, mu_m_new: false,
            mu_bg: 'def', mu_accent: 'def', mu_radius: 'def', mu_backdrop: 'def', mu_light: false, mu_motion: 'off',
            mu_style: 'under', mu_text: 'always', mu_delay: '0', mu_anim: 'none', mu_size: 'def', mu_align: 'def',
            mu_vote: 'always', mu_votestyle: 'def', mu_labels: 'always', mu_badges: 'def', mu_marks: 'always', mu_marker: 'always',
            mu_frame: 'def', mu_scale: 'none', mu_glow: false, mu_holder: false, mu_menu: 'def', mu_logo: true, mu_clock: true,
            mu_head_dim: false, mu_full: 'def', mu_descr: 'def', mu_btn: 'always', mu_btnstyle: 'def', mu_rate: true, mu_tagline: true,
            mu_meta: false, mu_poster: false, mu_noir: false, mu_imgq: 'def', mu_bgmode: 'off'
        });
        return null;
    }

    var COLORS = { blue: '#4c8dff', green: '#3ddc84', amber: '#ffb300', red: '#ff5252', violet: '#a46bff', cyan: '#22d3ee', pink: '#ff5fa2', gold: '#e8c268', mint: '#7ee8c0', orange: '#ff7a30' };
    var DARK_ACC = { blue: 1, red: 1, violet: 1 };
    var FONTS = { system: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif', rounded: 'ui-rounded,"SF Pro Rounded",Nunito,"Varela Round",sans-serif', condensed: '"Roboto Condensed","Arial Narrow",sans-serif-condensed,sans-serif', serif: 'Georgia,"Noto Serif","Times New Roman",serif' };
    var BG = { graphite: ['#121315', '#18191c'], black: ['#000', '#0a0a0a'], navy: ['#0b1020', '#121a30'], plum: ['#140d18', '#1e1424'], forest: ['#0b1411', '#121f1a'] };
    var RADIUS = { sharp: ['0', '0', '0', '0'], soft: ['.5em', '.4em', '.7em', '1.1em'], round: ['1.1em', '1.2em', '1.4em', '1.8em'] };
    var SCALE = { s: '1.04', m: '1.07' };
    var SIZES = { small: [0.85, 0.72], def: [1, 0.82], large: [1.2, 1] };
    var FOCUSABLE = ['.menu__item', '.settings-folder', '.settings-param', '.selectbox-item', '.simple-button', '.full-start__button', '.head__action', '.modal__button'];
    var CONTROLS = ['.menu__item', '.settings-folder', '.settings-param', '.selectbox-item', '.simple-button', '.full-start__button', '.modal__button', '.torrent-item', '.online-prestige'];
    var DESCR = ['.full-start-new__descr', '.full-start-new__text', '.full-start__text'];
    var OV = '.card:not(.card--wide):not(.card--small):not(.card--explorer)';
    var P = 'body:not(.true--mobile) ';

    // ---------- CSS-модули ----------
    var META_CSS = [
        '.card--mu .card__view{background-color:#3e3e3e;border-radius:1em}',
        '.card--mu .card__img{opacity:0;transition:opacity .3s ease}',
        '.card--mu .card__img.mu-ready,body.light--version .card--mu .card__img{opacity:1}',
        '.card--mu .card__quality{display:none}',
        '.card--mu .card__marker{right:.4em;top:.4em;left:auto;bottom:auto}',
        '.card--mu .card__icons{top:2em}',
        '.card--mu.card--tv .card__type{left:0;top:0;padding:.6em;border-radius:1.2em 0 .4em 0;white-space:nowrap;color:#fff;background:rgba(0,0,0,.82);display:flex;align-items:center;font-size:.8em;font-weight:700;line-height:1}',
        '.card--mu.card--tv .card__type.mu-ep{padding:.6em 1em}',
        '.card--mu.card--tv .card__type-label{margin-left:.5em}',
        '.card__metadata{position:absolute;left:0;right:0;bottom:0;padding:3.5em .75em .5em;color:#fff;border-radius:0 0 1em 1em;background:linear-gradient(to top,rgba(0,0,0,.95) 0%,rgba(0,0,0,.8) 45%,rgba(0,0,0,.4) 80%,rgba(0,0,0,0) 100%)}',
        '.card--wide .card__metadata{background:none;z-index:1}',
        '.metadata__genres{font-size:.75em;opacity:.95;margin-bottom:.35em;text-shadow:0 1px 3px rgba(0,0,0,.8)}',
        '.metadata__title{font-size:1.15em;line-height:1.2;max-height:3.6em;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.9);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}',
        '.metadata__bottom{margin-top:.45em;min-height:1em;display:flex;align-items:center;justify-content:space-between}',
        '.metadata__bottom>div{display:flex;align-items:center}',
        '.metadata__rating{font-size:.8em;margin-right:.5em;color:#ffd54a;font-weight:600;text-shadow:0 1px 3px rgba(0,0,0,.9)}',
        '.metadata__rating:before{content:"\\2605 "}',
        '.rating-excellent{color:#81c784}.rating-good{color:#64b5f6}.rating-average{color:#ff9800}.rating-poor{color:#ff7043}.rating-terrible{color:#e53935}',
        '.metadata__quality{margin-right:.5em;font-size:.8em;font-weight:700;text-transform:uppercase;text-shadow:0 1px 3px rgba(0,0,0,.9)}',
        '.mu-q-4k{color:#66bb6a}.mu-q-hd{color:#42a5f5}.mu-q-ts{color:#ef5350}',
        '.mu-nocolor{color:#fff!important}',
        '.metadata__year{font-size:.75em;opacity:.9;text-shadow:0 1px 3px rgba(0,0,0,.9)}'
    ].join('');

    var NOIR_CSS = [
        '.mu--noir .card__img,.mu--noir .full-episode__img img{filter:grayscale(1);transition:filter .25s ease}',
        '.mu--noir .card--mu .card__img{transition:opacity .3s ease,filter .25s ease}',
        '.mu--noir .card.focus .card__img,.mu--noir .card.hover .card__img,.mu--noir .card-episode.focus .full-episode__img img,.mu--noir .card-episode.hover .full-episode__img img,.mu--noir .card-episode.focus .card__img,.mu--noir .card-episode.hover .card__img{filter:none}',
        '.mu--noir .card.mu-no-noir .card__img{filter:none}',
        '.mu--noir-badges .metadata__rating,.mu--noir-badges .metadata__quality{filter:grayscale(1);transition:filter .25s ease}',
        '.mu--noir-badges .card.focus .metadata__rating,.mu--noir-badges .card.hover .metadata__rating,.mu--noir-badges .card.focus .metadata__quality,.mu--noir-badges .card.hover .metadata__quality{filter:none}'
    ].join('');

    var APPLE_CSS = [
        '.mu-apple .full-start-new__body{height:80vh}',
        '.mu-apple .full-start-new__right{display:flex;align-items:flex-end}',
        '.mu-apple .full-start-new__title{font-size:2.5em;font-weight:700;line-height:1.2;margin-bottom:.5em;text-shadow:0 0 .1em rgba(0,0,0,.3)}',
        '.mu-ap__logo{margin-bottom:.5em;opacity:0;transform:translateY(20px);transition:opacity .4s ease-out,transform .4s ease-out}',
        '.mu-ap__logo.loaded{opacity:1;transform:none}',
        '.mu-ap__logo img{display:block;max-width:calc(35vw*var(--mu-logo,1));max-height:calc(180px*var(--mu-logo,1));width:auto;height:auto;object-fit:contain;object-position:left center}',
        '.mu-ap__wrap{font-size:calc(100%*var(--mu-text,1))}',
        '.mu-ap__meta,.mu-ap__ratings,.mu-ap__dw,.mu-ap__info{opacity:0;transform:translateY(15px);transition:opacity .4s ease-out,transform .4s ease-out}',
        '.mu-ap__meta.show,.mu-ap__ratings.show,.mu-ap__dw.show,.mu-ap__info.show{opacity:1;transform:none}',
        '.mu-ap__meta{display:flex;align-items:center;color:#fff;font-size:1.1em;margin-bottom:.5em;line-height:1}',
        '.mu-ap__net{display:inline-flex;align-items:center}',
        '.mu-ap__net img{display:block;max-height:.8em;width:auto;filter:brightness(0) invert(1)}',
        '.mu-ap__mt{margin-left:1em}',
        '.mu-ap__meta .full-start__pg{margin:0 0 0 .6em;padding:.2em .5em;font-size:.85em;font-weight:600;border:1.5px solid rgba(255,255,255,.4);border-radius:.3em;background:rgba(255,255,255,.1);line-height:1}',
        '.mu-ap__ratings{display:flex;align-items:center;gap:.8em;margin-bottom:.5em}',
        '.mu-ap__ratings>div{display:flex;align-items:center;gap:.35em;font-weight:600}',
        '.mu-ap__rl{opacity:.7;font-size:.8em}',
        '.mu-ap__dw{background:transparent;padding:0;border-radius:1em;width:fit-content;transition:padding .25s ease,transform .25s ease,opacity .4s ease-out}',
        '.mu-ap__dw.focus{background:linear-gradient(135deg,rgba(255,255,255,.28),rgba(255,255,255,.18));padding:.15em .4em 0 .7em;box-shadow:inset 0 1px 0 rgba(255,255,255,.35);transform:scale(1.07)}',
        '.mu-ap__descr{color:rgba(255,255,255,.6);font-size:.95em;line-height:1.5;margin-bottom:.5em;max-width:calc(35vw*var(--mu-text,1));display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}',
        '.focus .mu-ap__descr{color:rgba(255,255,255,.92)}',
        '.mu-ap__info{color:rgba(255,255,255,.75);line-height:1.4;margin-bottom:.5em}',
        '.mu-ap__badges{display:inline-flex;align-items:center;gap:.4em;margin-left:.6em;opacity:0;transition:opacity .3s}.mu-ap__badges.show{opacity:1}',
        '.mu-ap__badge{font-size:.7em;font-weight:700;padding:.15em .45em;border:1.5px solid rgba(255,255,255,.55);border-radius:.3em;color:rgba(255,255,255,.9);line-height:1.2}',
        '.mu-ap__left{flex-grow:1}.mu-ap__right{display:flex;align-items:center;flex-shrink:0;position:relative}',
        '.mu-apple .full-start-new__reactions{margin:0;display:flex;flex-direction:column-reverse;align-items:flex-end}',
        '.mu-apple .full-start-new__reactions:not(.focus)>div:not(:first-child){display:none}',
        '.mu-apple .full-start-new__reactions.focus{gap:.5em}',
        '.mu-apple .full-start-new__reactions>div:first-child .reaction{display:flex!important;align-items:center!important;background-color:transparent!important;gap:0!important}',
        '.mu-apple .full-start-new__reactions>div:first-child .reaction__icon{background-color:rgba(0,0,0,.3)!important;border-radius:5em;padding:.5em;width:2.6em!important;height:2.6em!important}',
        '.mu-apple .full-start-new__rate-line{margin:0;height:0;overflow:hidden;opacity:0;pointer-events:none}',
        '.mu-apple .full-start__status{display:none}',
        '.mu-apple .full-start__background{height:calc(100% + 6em);left:0!important;opacity:0!important;transition:opacity .6s ease-out!important;animation:none!important;transform:none!important}',
        '.mu-apple .full-start__background.loaded{opacity:1!important}',
        'body:not(.menu--open) .mu-apple .full-start__background{-webkit-mask-image:none;mask-image:none}',
        '.mu-ap__overlay{width:90vw;background:linear-gradient(to right,rgba(0,0,0,.79) 0%,rgba(0,0,0,.5) 25%,rgba(0,0,0,.26) 45%,rgba(0,0,0,.12) 55%,rgba(0,0,0,.04) 60%,rgba(0,0,0,0) 65%);transition:box-shadow .4s ease}',
        '.mu-ap__overlay.mu-scrolled{box-shadow:inset 0 0 0 100vmax rgba(0,0,0,.5)}',
        // серии
        '.mu-apple .full-episode--small{width:20em!important;height:auto!important;margin-right:1.5em!important;background:none!important;display:flex!important;flex-direction:column!important;transition:transform .5s cubic-bezier(.16,1,.3,1)!important}',
        '.mu-apple .full-episode--small.focus{transform:scale(1.03) translateY(-6px);z-index:10}',
        '.mu-apple .full-episode__img{padding-bottom:56.25%!important;border-radius:.8em!important;margin-bottom:1em!important;background:rgba(255,255,255,.05)!important;position:relative!important;overflow:hidden!important;transition:box-shadow .5s}',
        '.mu-apple .full-episode.focus .full-episode__img{box-shadow:0 0 0 1px rgba(255,255,255,.2),0 26px 65px rgba(0,0,0,.4)!important}',
        '.mu-apple .full-episode__img img{border-radius:.8em!important;object-fit:cover!important}',
        '.mu-apple .full-episode--next .full-episode__img:after{border:none!important}',
        '.mu-apple .full-episode__time{position:absolute;bottom:.8em;left:.8em;background:rgba(0,0,0,.6);padding:.2em .5em;border-radius:.4em;font-size:.75em;font-weight:600;color:#fff;z-index:2}',
        '.mu-apple .full-episode__time:empty{display:none}',
        '.mu-apple .full-episode__body{position:static!important;display:flex!important;flex-direction:column!important;background:none!important;padding:0 .5em!important;opacity:.6;transition:opacity .3s}',
        '.mu-apple .full-episode.focus .full-episode__body{opacity:1}',
        '.mu-apple .full-episode__num{font-size:.75em!important;font-weight:600!important;text-transform:uppercase!important;color:rgba(255,255,255,.4)!important;margin-bottom:.2em!important}',
        '.mu-apple .full-episode__name{font-size:1.1em!important;font-weight:600!important;color:#fff!important;margin-bottom:.4em!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}',
        '.mu-apple .full-episode__overview{font-size:.85em!important;line-height:1.4!important;color:rgba(255,255,255,.5)!important;display:-webkit-box!important;-webkit-line-clamp:2!important;-webkit-box-orient:vertical!important;overflow:hidden!important;height:2.8em!important;margin-bottom:.6em!important}',
        '.mu-apple .full-episode__date{font-size:.8em!important;color:rgba(255,255,255,.3)!important}',
        '.mu-apple .full-episode__viewed{top:.8em!important;right:.8em!important;background:rgba(0,0,0,.5)!important;border-radius:50%!important;padding:.3em!important}',
        // персоны
        '.mu-apple .full-person{display:flex!important;flex-direction:column!important;align-items:center!important;width:10.7em!important;background:none!important;transition:transform .5s cubic-bezier(.16,1,.3,1)!important;animation:none!important}',
        '.mu-apple .full-person.focus{transform:scale(1.08) translateY(-6px)!important;z-index:10}',
        '.mu-apple .full-person__photo{width:9.4em!important;height:9.4em!important;margin:0 0 .3em!important;border-radius:50%!important;overflow:hidden!important;background:rgba(255,255,255,.05)!important;flex-shrink:0!important;transition:box-shadow .5s}',
        '.mu-apple .full-person.focus .full-person__photo{box-shadow:inset 0 0 0 2px rgba(255,255,255,.35),0 12px 30px rgba(0,0,0,.4)}',
        '.mu-apple .full-person__photo img{width:100%!important;height:100%!important;object-fit:cover!important;border-radius:50%!important}',
        '.mu-apple.mu-poster-high .full-person__photo img{object-position:center calc(50% + 20px)!important}',
        '.mu-apple .full-person__photo img[src*="actor.svg"],.mu-apple .full-person__photo img[src*="img_broken.svg"]{object-position:center!important}',
        '.mu-apple .full-person__body{display:flex!important;flex-direction:column!important;align-items:center!important;text-align:center!important;width:100%!important}',
        '.mu-apple .full-person__name,.mu-apple .full-person__role{width:100%;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}',
        '.mu-apple .full-person__name{font-size:1em!important;font-weight:600!important;color:#fff!important}',
        '.mu-apple .full-person__role{font-size:.8em!important;color:rgba(255,255,255,.5)!important}',
        '.mu-apple .full-person.focus .full-person__role{color:#fff!important}',
        // окно описания
        '.mu-ov{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;display:flex;align-items:center;justify-content:center;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .3s,visibility .3s}',
        '.mu-ov.show{opacity:1;visibility:visible;pointer-events:all}',
        '.mu-ov__bg{position:absolute;top:0;left:0;right:0;bottom:0;-webkit-backdrop-filter:blur(60px);backdrop-filter:blur(60px);background:rgba(0,0,0,.45)}',
        '.mu-ov__content{position:relative;z-index:1;max-width:60vw;max-height:90vh;overflow-y:auto}',
        '.mu-ov__logo{text-align:center;margin-bottom:1.5em;display:none}.mu-ov__logo img{max-width:40vw;max-height:150px;object-fit:contain}',
        '.mu-ov__title{font-size:2em;font-weight:600;margin-bottom:1em;text-align:center}',
        '.mu-ov__text{font-size:1.2em;line-height:1.6;color:rgba(255,255,255,.9);white-space:pre-wrap;margin-bottom:1.5em}',
        '.mu-ov__details{display:flex;flex-wrap:wrap;margin:-1em}.mu-ov__details>*{margin:1em}',
        '.mu-ov__n{font-size:1.1em;margin-bottom:.5em}.mu-ov__b{font-size:1.2em;opacity:.6}'
    ].join('');

    var TRAILER_CSS = [
        '.mu-trailer{position:fixed;top:0;left:0;width:100%;height:100%;z-index:0;opacity:0;transition:opacity .4s;background:#000;overflow:hidden;display:flex;align-items:center;justify-content:center}',
        '.mu-trailer.on{opacity:1}',
        '.mu-trailer iframe{border:0;width:100%;height:100%;flex-shrink:0;pointer-events:none}',
        '.mu-bg-off .full-start__background:not(.mu-ap__overlay){opacity:0!important}'
    ].join('');

    // ---------- генерация CSS ----------
    function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
    function motion() { if (on('mu_perf')) return 'off'; var m = str('mu_motion'); if (m !== 'full' && m !== 'lite' && m !== 'off') m = 'full'; return (m !== 'off' && reducedMotion()) ? 'off' : m; }
    function foc(list, extra, pre) { pre = pre || ''; var r = []; list.forEach(function (s) { r.push(pre + s + '.focus' + extra, pre + s + '.hover' + extra); }); return r.join(','); }
    function each(list, extra) { return list.map(function (s) { return s + extra; }).join(','); }
    function idleSel(t, root) { return t.map(function (x) { return P + root + ' ' + x; }).join(','); }
    function activeSel(t, root) { return t.map(function (x) { return foc([root], ' ' + x, P); }).join(','); }
    function reveal(targets, mode, opt) {
        if (mode === 'always') return '';
        var root = opt.root || '.card';
        if (mode === 'hide') return idleSel(targets, root) + '{' + opt.hide + '}';
        var tr = opt.dur ? (opt.rise ? 'opacity .12s ease,transform .12s ease' : 'opacity .12s ease') : 'opacity 0ms';
        var trOn = opt.rise && opt.dur ? 'opacity ' + opt.dur + 'ms ease ' + opt.delay + 'ms,transform ' + opt.dur + 'ms ease ' + opt.delay + 'ms' : 'opacity ' + opt.dur + 'ms ease ' + opt.delay + 'ms';
        return idleSel(targets, root) + '{opacity:0;' + (opt.rise ? 'transform:translateY(.4em);' : '') + 'transition:' + tr + '}' +
            activeSel(targets, root) + '{opacity:1;' + (opt.rise ? 'transform:none;' : '') + 'transition:' + trOn + '}';
    }

    function build() {
        if (!on('mu_enabled')) return '';
        var css = [], acc = COLORS[str('mu_accent')] || null, rad = RADIUS[str('mu_radius')] || null;
        var mo = motion(), animSet = str('mu_anim');
        var anim = mo === 'off' ? 'none' : (mo === 'lite' && animSet === 'rise' ? 'fade' : animSet);
        var dur = anim === 'none' ? 0 : (mo === 'lite' ? 160 : 260);
        var delay = parseInt(str('mu_delay'), 10) || 0;
        var ro = { rise: anim === 'rise', dur: dur, delay: delay };
        var meta = on('mu_meta'), ovl = str('mu_style') === 'overlay', cinema = str('mu_full') === 'cinema', textMode = str('mu_text');

        css.push(':root{--mu-logo:' + ((parseInt(str('mu_ap_logo'), 10) || 100) / 100) + ';--mu-text:' + ((parseInt(str('mu_ap_text'), 10) || 100) / 100) + '}');

        // 1. общий вид
        var bg = BG[str('mu_bg')];
        if (bg) css.push('html,body{background:' + bg[0] + '!important}.selectbox__content,.modal__content,.settings__content{background-color:' + bg[1] + '!important}');
        var bd = str('mu_backdrop');
        if (bd === 'dim' && !cinema && !appleOn) css.push('.background{opacity:.35!important}');
        if (bd === 'off') css.push('.background{opacity:0!important}');
        if (on('mu_light')) css.push('.items-line__title,.full-start__title,.full-start-new__title,.menu__text,.head__title{font-weight:300!important}');
        if (acc) css.push(foc(FOCUSABLE, '') + '{background-color:' + acc + '!important;color:' + (DARK_ACC[str('mu_accent')] ? '#fff' : '#000') + '!important}');
        if (rad) {
            css.push(each(CONTROLS, '') + '{border-radius:' + rad[1] + '!important}');
            css.push('.modal__content{border-radius:' + rad[2] + '!important}');
            css.push('.card .card__view,.card .card__img,.full-start__poster,.full-start-new__poster,.full-start__poster img,.full-start-new__poster img{border-radius:' + rad[0] + '!important}');
        }

        // 2. карточки
        if (on('mu_holder')) css.push('.card .card__view{background:linear-gradient(145deg,#25272d,#16171b)}');
        var size = str('mu_size'), sz = SIZES[size] || SIZES.def, align = str('mu_align') === 'center';

        if (meta) {
            css.push(META_CSS);
            css.push(reveal(['.metadata__title', '.metadata__genres'], textMode, merge(ro, { hide: 'display:none!important' })));
        } else if (ovl) {
            var aBot = 0.65, tBot = aBot + sz[1] * 1.25 + 0.1;
            css.push(OV + '{position:relative}');
            css.push(OV + ' .card__title,' + OV + ' .card__age{position:absolute!important;left:0!important;right:0!important;margin:0!important;padding:0 .75em!important;box-sizing:border-box;z-index:3;pointer-events:none;text-align:' + (align ? 'center' : 'left') + '!important;text-shadow:0 1px 4px rgba(0,0,0,.7)}');
            css.push(OV + ' .card__title{font-size:' + sz[0] + 'em!important;bottom:' + (tBot / sz[0]).toFixed(2) + 'em!important;color:#fff!important;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}');
            css.push(OV + ' .card__age{font-size:' + sz[1] + 'em!important;bottom:' + (aBot / sz[1]).toFixed(2) + 'em!important;color:rgba(255,255,255,.75)!important;line-height:1.25}');
            css.push(OV + ' .card__view:before{content:"";position:absolute;left:0;right:0;bottom:0;height:55%;z-index:1;pointer-events:none;border-radius:inherit;background:linear-gradient(to top,rgba(0,0,0,.88),rgba(0,0,0,.45) 55%,rgba(0,0,0,0))}');
            css.push(reveal(['.card__title', '.card__age'], textMode, merge(ro, { root: OV, hide: 'display:none!important' })));
            css.push(reveal(['.card__view:before'], textMode, merge(ro, { root: OV, hide: 'display:none!important', rise: false })));
        } else {
            css.push(reveal(['.card__title', '.card__age'], textMode, merge(ro, { hide: 'opacity:0!important' })));
            if (size === 'small') css.push('.card .card__title{font-size:.85em!important}.card .card__age{font-size:.75em!important}');
            if (size === 'large') css.push('.card .card__title{font-size:1.2em!important}.card .card__age{font-size:1em!important}');
            if (align) css.push('.card .card__title,.card .card__age{text-align:center!important}');
        }

        css.push(reveal(['.card__icons'], str('mu_marks'), merge(ro, { hide: 'display:none!important', rise: false })));
        if (str('mu_marker') === 'hide') css.push('.card .card__marker{display:none!important}');
        if (!meta) {
            css.push(reveal(['.card__vote'], str('mu_vote'), merge(ro, { hide: 'display:none!important', rise: false })));
            css.push(reveal(['.card__type', '.card__quality'], str('mu_labels'), merge(ro, { hide: 'display:none!important', rise: false })));
            if (str('mu_votestyle') === 'pill') {
                css.push('.card .card__vote{top:.5em!important;right:.5em!important;border-radius:2em!important;padding:.2em .6em!important;background:rgba(0,0,0,.62)!important;color:#fff!important;font-weight:600}');
                css.push('.card .card__vote:before{content:"\\2605";color:#ffc107;margin-right:.3em;font-size:.9em}');
            }
            if (str('mu_badges') === 'pill') {
                css.push('.card .card__type{top:.5em!important;left:.5em!important;border-radius:2em!important;padding:.2em .6em!important}');
                css.push('.card .card__quality{border-radius:.4em!important;padding:.15em .5em!important;font-weight:700}');
            }
            if (ovl) css.push(OV + ' .card__quality{left:auto!important;right:.5em!important;bottom:.55em!important}');
            else if (str('mu_badges') === 'pill') css.push('.card .card__quality{left:.5em!important;bottom:.5em!important}');
        }

        // 3. рамка, увеличение, тень
        var frame = str('mu_frame'), FR = '.card.focus .card__view::after,.card.hover .card__view::after';
        if (frame === 'none') css.push(FR + '{display:none!important}');
        else {
            var fp = [];
            if (frame === 'thin') fp.push('border-width:.12em!important');
            if (acc) fp.push('border-color:' + acc + '!important');
            if (rad) fp.push('border-radius:' + rad[3] + '!important');
            if (fp.length) css.push(FR + '{' + fp.join(';') + '}');
        }
        var sc = mo === 'full' ? (SCALE[str('mu_scale')] || (frame === 'none' ? '1.06' : null)) : null;
        if (sc) {
            if (ovl && !meta) { css.push(OV + '{transition:transform .25s ease}'); css.push(foc([OV], '') + '{transform:scale(' + sc + ')}'); }
            else { css.push('.card .card__view{transition:transform .25s ease}'); css.push('.card.focus .card__view,.card.hover .card__view{transform:scale(' + sc + ')}'); }
        }
        if (on('mu_glow') && !on('mu_perf')) css.push('.card.focus .card__view,.card.hover .card__view{box-shadow:0 .5em 1.4em rgba(0,0,0,.5)}');
        css.push(NOIR_CSS);

        // 4. меню, 5. шапка
        if (str('mu_menu') === 'min') {
            css.push('.menu__split{display:none!important}');
            css.push('.menu__item{opacity:.55' + (mo !== 'off' ? ';transition:opacity .2s ease' : '') + '}');
            css.push(foc(['.menu__item'], '') + ',.menu__item.active{opacity:1}');
        }
        if (!on('mu_clock')) css.push('.head__time{display:none!important}');
        if (!on('mu_logo')) css.push('.head__logo-icon{display:none!important}');
        if (on('mu_head_dim')) {
            css.push('.head__action{opacity:.6' + (mo !== 'off' ? ';transition:opacity .2s ease' : '') + '}');
            css.push(foc(['.head__action'], '') + '{opacity:1}');
        }

        // 6. страница фильма
        if (appleOn) { css.push(on('mu_kenburns') && mo === 'full' ? APPLE_CSS.replace(';animation:none!important;transform:none!important', '') : APPLE_CSS); if (!on('mu_ap_ratings')) css.push('.mu-ap__ratings{display:none!important}'); }
        if (cinema) {
            css.push('.full-start-new__left,.full-start__left{display:none!important}');
            css.push('.full-start-new__right,.full-start__right{width:100%!important;max-width:60em;flex-basis:auto!important}');
            css.push('.full-start-new,.full-start{background:linear-gradient(90deg,rgba(0,0,0,.85),rgba(0,0,0,.5) 55%,rgba(0,0,0,0) 85%),linear-gradient(0deg,rgba(0,0,0,.6),rgba(0,0,0,0) 40%)}');
            css.push('.full-start-new__title,.full-start__title{font-size:2.6em;line-height:1.1;text-shadow:0 2px 12px rgba(0,0,0,.6)}');
            css.push(each(DESCR, '') + '{text-shadow:0 1px 6px rgba(0,0,0,.7)}');
        }
        var descr = str('mu_descr');
        if (descr === 'clamp') css.push(each(DESCR, '') + '{display:-webkit-box!important;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}');
        if (descr === 'hide') css.push(each(DESCR, '') + '{display:none!important}');
        if (str('mu_btn') === 'focus') {
            if (mo !== 'off') css.push('@keyframes mu-fade{from{opacity:0}to{opacity:1}}');
            css.push(P + '.full-start__button svg+span{display:none!important}');
            css.push(foc(['.full-start__button'], ' svg+span', P) + '{display:inline-block!important' + (mo !== 'off' ? ';animation:mu-fade .25s ease' : '') + '}');
        }
        if (str('mu_btnstyle') === 'glass') {
            css.push('.full-start__button{background:rgba(255,255,255,.1)!important' + (mo !== 'off' ? ';transition:background-color .2s ease' : '') + '}');
            css.push(foc(['.full-start__button'], '') + '{background:' + (acc || '#fff') + '!important;' + (acc ? '' : 'color:#000!important') + '}');
        }
        if (!on('mu_rate')) css.push('.full-start__rate{display:none!important}');
        if (!on('mu_tagline')) css.push('.full--tagline{display:none!important}');
        extraCss(css, { acc: acc, mo: mo, meta: meta });
        if (str('mu_bgmode') === 'trailer') css.push(TRAILER_CSS);
        return css.filter(Boolean).join('\n');
    }

    function extraCss(css, c) {
        var acc = c.acc || '#fff', perf = on('mu_perf'), full = c.mo === 'full', v;
        var CARD = '.items-line .card:not(.card--wide):not(.card--small):not(.card--category):not(.card--collection)';
        var F = '.card.focus .card__view,.card.hover .card__view';
        if (FONTS[str('mu_font')]) css.push('body{font-family:' + FONTS[str('mu_font')] + '!important}');
        v = { xs: '10.5em', s: '11.6em', l: '14.4em', xl: '16em' }[str('mu_cardw')]; if (v) css.push(CARD + '{width:' + v + '!important}');
        v = { tight: '.6em', wide: '1.8em' }[str('mu_gap')]; if (v) css.push('.items-line .card{margin-right:' + v + '!important}');
        if (on('mu_dim')) css.push(P + '.items-line .card .card__view{opacity:.55' + (c.mo !== 'off' ? ';transition:opacity .25s ease,transform .25s ease' : '') + '}' + P + '.items-line .card.focus .card__view,' + P + '.items-line .card.hover .card__view{opacity:1}');
        if (on('mu_glowacc') && !perf) css.push(F + '{box-shadow:0 0 0 .1em ' + acc + ',0 0 1.6em ' + acc + '!important}');
        if (on('mu_shine') && full && (c.meta || str('mu_style') !== 'overlay')) css.push('@keyframes mu-shine{from{background-position:180% 0}to{background-position:-80% 0}}.card.focus .card__view::before,.card.hover .card__view::before{content:"";position:absolute;left:0;top:0;right:0;bottom:0;z-index:2;pointer-events:none;border-radius:inherit;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.22) 50%,transparent 60%) no-repeat;background-size:250% 100%;background-position:-80% 0;animation:mu-shine .9s ease}');
        if (on('mu_glass') && !perf) {
            var G_ = '.selectbox__content,.modal__content,.settings__content';
            css.push(G_ + '{background-color:rgba(22,24,30,.94)!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}');
            css.push('@supports ((-webkit-backdrop-filter:blur(1px)) or (backdrop-filter:blur(1px))){' + G_ + '{background-color:rgba(22,24,30,.62)!important;-webkit-backdrop-filter:blur(28px) saturate(1.4);backdrop-filter:blur(28px) saturate(1.4)}}');
        }
        if (on('mu_rowbar')) css.push('.items-line__title{position:relative;padding-left:.7em!important}.items-line__title:before{content:"";position:absolute;left:0;top:18%;bottom:18%;width:.18em;border-radius:1em;background:' + acc + '}');
        v = str('mu_progress');
        if (v !== 'def') {
            css.push('.time-line{height:' + (v === 'thick' ? '.45em' : '.25em') + '!important;border-radius:1em;overflow:hidden}.time-line>div{height:100%!important;border-radius:1em;background:' + acc + '!important}');
            css.push('.player-panel__position{background-color:' + acc + '!important}');
        }
        if (on('mu_player')) css.push('.player-panel__body,.player-info__body{border-radius:1.2em!important;background:rgba(12,13,16,.82)!important}.player-panel .button.focus{background-color:' + acc + '!important;color:' + (DARK_ACC[str('mu_accent')] ? '#fff' : '#000') + '!important}');
        if (on('mu_torrent')) css.push('.torrent-item,.online-prestige{background:rgba(255,255,255,.05)!important}.torrent-item.focus,.online-prestige.focus{background:rgba(255,255,255,.14)!important;box-shadow:inset .25em 0 0 ' + acc + '}.torrent-item.focus::after,.online-prestige.focus::after{display:none!important}');
        if (on('mu_vignette') && !perf) css.push('.background:after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;background:radial-gradient(ellipse at 50% 40%,rgba(0,0,0,0) 35%,rgba(0,0,0,.75) 100%)}');
        if (c.meta) {
            v = { light: '.75', strong: '1.25' }[str('mu_scrim')];
            if (v) css.push('.card__metadata{background:linear-gradient(to top,rgba(0,0,0,' + (v < 1 ? '.8' : '1') + ') 0%,rgba(0,0,0,' + (0.7 * v).toFixed(2) + ') 50%,rgba(0,0,0,0) 100%)}');
            css.push('.card--mu .card__metadata{border-radius:0 0 ' + (RADIUS[str('mu_radius')] ? RADIUS[str('mu_radius')][0] + ' ' + RADIUS[str('mu_radius')][0] : '1em 1em') + '}.card--wide .card__metadata{background:none}');
            css.push('.mu-new{display:inline-block;margin-bottom:.45em;padding:.2em .55em;border-radius:.4em;font-size:.65em;font-weight:800;letter-spacing:.06em;text-transform:uppercase;background:' + acc + ';color:' + (DARK_ACC[str('mu_accent')] ? '#fff' : '#000') + '}');
        }
        css.push('.mu-prog{position:absolute;left:.75em;right:.75em;bottom:.2em;height:.2em;border-radius:1em;background:rgba(255,255,255,.25);overflow:hidden;z-index:4}.mu-prog>i{display:block;height:100%;background:' + acc + '}');
        if (on('mu_m_top')) css.push('.card.mu-top .card__view{box-shadow:0 0 0 .12em #e8c268}');
        if (appleOn) {
            css.push('.mu-ap__descr{-webkit-line-clamp:' + (parseInt(str('mu_ap_lines'), 10) || 4) + '}.mu-ap__ratings>div{margin-right:.8em}.mu-ap__badge{margin-right:.4em}.mu-ap__crew{font-size:.9em;max-width:45vw}.mu-ap__orig{opacity:.55;margin-bottom:.5em}');
            if (on('mu_kenburns') && full) css.push('@keyframes mu-kb{from{transform:scale(1)}to{transform:scale(1.09)}}.mu-apple img.full-start__background:not(.mu-ap__overlay){animation:mu-kb 28s ease-in-out infinite alternate!important}');
        }
        if (perf) css.push('*{text-shadow:none!important}.mu-ov__bg{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgba(0,0,0,.92)}');
    }

    // ночной режим: лёгкий слой поверх интерфейса, без дорогих filter
    function night() {
        var m = str('mu_night'), h = new Date().getHours(), n = document.getElementById('mu-night');
        var show = on('mu_enabled') && (m === 'on' || m === 'warm' || (m === 'auto' && (h >= 22 || h < 7)));
        if (!show) { if (n && n.parentNode) n.parentNode.removeChild(n); return; }
        if (!n) { n = document.createElement('div'); n.id = 'mu-night'; document.body.appendChild(n); }
        var a = (parseInt(str('mu_nightlvl'), 10) || 25) / 100;
        n.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:100000;pointer-events:none;background:' + (m === 'on' ? 'rgba(0,0,0,' : 'rgba(60,24,0,') + a + ')';
    }

    var lastCss = null;
    function toggleBody(cls, v) { var b = document.body; if (b && b.classList) b.classList[v ? 'add' : 'remove'](cls); }
    function apply() {
        var en = on('mu_enabled');
        toggleBody('mu--noir', en && on('mu_noir'));
        toggleBody('mu--noir-badges', en && on('mu_noir') && on('mu_noir_badges'));
        night();
        var css = build();
        if (css === lastCss) return;
        lastCss = css;
        var s = document.getElementById(STYLE_ID);
        if (!css) { if (s && s.parentNode) s.parentNode.removeChild(s); return; }
        if (!s) { s = document.createElement('style'); s.id = STYLE_ID; document.head.appendChild(s); }
        s.textContent = css;
    }
    var schedule = debounce(apply, 40);

    // ---------- Obsidian: метки на постере, качество, постер, номер серии ----------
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

    var queue = [], active = 0, qPending = {};
    function pump() {
        while (active < (on('mu_perf') ? 3 : 6) && queue.length) { active++; queue.pop()(function () { active--; pump(); }); }
    }
    function getQuality(card, cb) {
        var key = cardKey(card); if (!key) return;
        var c = qCache.get(key); if (c !== null) { if (c) cb(c); return; }
        if (qPending[key]) { qPending[key].push(cb); return; }
        if (queue.length >= 100) return;
        qPending[key] = [cb];
        var t = pick(QUALITY_API), id = card.imdb_id ? 'imdb/' + encodeURIComponent(card.imdb_id) : card.kinopoisk_id ? 'kp/' + encodeURIComponent(card.kinopoisk_id) : 'tmdb/' + encodeURIComponent(card.id);
        var byTmdb = id.indexOf('tmdb/') === 0, tv = key.indexOf('tv_') === 0;
        queue.push(function (done) {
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
        pump();
    }

    var pPending = {};
    function fetchMeta(card, cb) {
        var key = card.media_type + '_' + card.id;
        if (pPending[key]) { pPending[key].push(cb); return; }
        pPending[key] = [cb];
        var tv = card.media_type === 'tv';
        var path = tv ? 'tv/' + card.id + '?append_to_response=images&include_image_language=null' : card.media_type + '/' + card.id + '/images?include_image_language=null';
        var r = new Lampa.Reguest(); r.timeout(10000);
        function fin(v) { var l = pPending[key]; delete pPending[key]; (l || []).forEach(function (f) { try { f(v); } catch (e) {} }); }
        r['native'](Lampa.TMDB.api(path + '&api_key=' + Lampa.TMDB.key()), function (res) {
            var im = tv ? res && res.images : res, p = im && im.posters && im.posters[0] ? im.posters[0].file_path : null, ep = '';
            if (tv) { var l = res && res.last_episode_to_air; ep = l ? 'S' + l.season_number + ':E' + l.episode_number : ''; }
            pCache.set(key, { p: p || '', e: ep }); fin({ p: p, e: ep });
        }, function (x) { if (x && x.status === 404) pCache.set(key, { p: '', e: '' }); fin(null); });
    }
    function posterOf(card) { var c = pCache.get(card.media_type + '_' + card.id); return c ? (c.p || null) : undefined; }
    function getPoster(card, cb) {
        var p = posterOf(card); if (p !== undefined) { setTimeout(function () { cb(p, !!p); }, 0); return; }
        fetchMeta(card, function (v) { cb(v && v.p, !!(v && v.p)); });
    }
    function getEpisode(card, cb) {
        var c = pCache.get(card.media_type + '_' + card.id); if (c) { if (c.e) cb(c.e); return; }
        fetchMeta(card, function (v) { if (v && v.e) cb(v.e); });
    }
    function posterSize() {
        var q = on('mu_enabled') ? str('mu_imgq') : 'def';
        return { low: 'w300', medium: 'w780', high: 'original' }[q] || Lampa.Storage.field('poster_size') || 'w300';
    }
    function tmdbPoster(p) {
        if (!p) return null; if (/^https?:\/\//.test(p) || p.indexOf('//') === 0) return p; if (p.charAt(0) !== '/') p = '/' + p;
        return Lampa.TMDB.image('t/p/' + posterSize() + p);
    }

    function ratingOf(d) { return parseFloat(d.imdb_rating) || parseFloat(d.kp_rating) || parseFloat(d.vote_average) || 0; }
    function addNew(box, d) {
        if (!on('mu_m_new')) return;
        var s = d.release_date || d.first_air_date; if (!s) return;
        var days = (Date.now() - new Date(s.replace(/-/g, '/')).getTime()) / 864e5; if (!(days < 45)) return;
        var e = el('div', 'mu-new'); e.textContent = days < 0 ? 'Скоро' : 'Новинка'; box.appendChild(e);
    }
    function addProgress(c) {
        if (!on('mu_m_progress') || isTv(c.data) || !c.data.original_title || !Lampa.Timeline) return;
        try {
            var t = Lampa.Timeline.view(Lampa.Utils.hash(c.data.original_title)), view = c.html.querySelector('.card__view');
            var old = view.querySelector('.mu-prog'); if (old) view.removeChild(old);
            if (!t || !(t.percent > 0)) return;
            var p = el('div', 'mu-prog'), i = el('i'); i.style.width = Math.min(100, t.percent) + '%'; p.appendChild(i); view.appendChild(p);
        } catch (e) {}
    }
    function addRating(box, d) {
        if (!on('mu_m_rating')) return;
        var v = ratingOf(d); if (!v) return;
        var s = el('span', 'metadata__rating ' + (on('mu_m_color') ? ratingClass(v) : 'mu-nocolor')); s.textContent = v.toFixed(1); box.appendChild(s);
    }
    function addQuality(box, c) {
        if (!on('mu_m_quality')) return;
        var d = c.data, s = el('span', 'metadata__quality'); s.style.display = 'none'; box.appendChild(s);
        c.muQ = function () { getQuality(d, function (q) { d.release_quality = q; s.className = 'metadata__quality mu-q-' + q + (on('mu_m_color') ? '' : ' mu-nocolor'); s.textContent = q; s.style.display = ''; }); };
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
            addNew(m, d);
            if (on('mu_m_genres')) { var g = genresOf(d); if (g.length) { var ge = el('div', 'metadata__genres'); ge.textContent = g.join(', '); m.appendChild(ge); } }
            var tt = d.title || d.name || d.original_title || d.original_name || '';
            if (tt) { var te = el('div', 'metadata__title'); te.textContent = tt; m.appendChild(te); }
        }
        addRating(wide ? r : l, d); addQuality(wide ? r : l, c); addYear(r, d);
        if (ratingOf(d) >= 8) c.html.classList.add('mu-top');
        b.appendChild(l); b.appendChild(r); m.appendChild(b); view.appendChild(m);
    }
    function tvLabel(c) {
        if (!isTv(c.data)) return null; var t = c.html.querySelector('.card__type');
        if (t && !t._mu) { t._mu = true; t.textContent = 'TV'; } return t;
    }
    function watchImg(im) {
        if (!im || !im.addEventListener) return;
        var f = function () { if ((im.src || '').indexOf('img_load.svg') === -1) im.classList.add('mu-ready'); else im.classList.remove('mu-ready'); };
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
        timer = setTimeout(function () { if (done) return; done = true; fallback(); }, 2000);
        getPoster(c.data, function (path, ok) {
            if (done) return; done = true; clearTimeout(timer);
            var u = ok ? tmdbPoster(path) : null; if (!u) { fallback(); return; }
            var im = c.img; if (!im || !im.parentNode) return;
            if ((im.src || '').indexOf(u) !== -1) { use(u); return; }
            var pre = new Image(); pre.onload = function () { use(u); }; pre.onerror = fallback; pre.src = u;
        });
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
            var dd = c.data; // карточки персон остаются цветными в «нуаре»
            if (dd && (dd.gender !== undefined || dd.known_for !== undefined || dd.known_for_department !== undefined) && c.html) c.html.classList.add('mu-no-noir');
            if (!use) return;
            watchImg(c.img);
            if (!dd.original_name && !dd.title) return;
            dd.media_type = dd.media_type || (dd.first_air_date ? 'tv' : 'movie');
            buildMeta(c, wide); tvLabel(c);
        };
        var ou = map.Card.onUpdate;
        map.Card.onUpdate = function () { if (this.mu) addProgress(this); if (typeof ou === 'function') return ou.apply(this, arguments); };
        var ov = map.Card.onVisible;
        map.Card.onVisible = function () {
            var c = this;
            if (c.mu) {
                var t = tvLabel(c);
                if (t && on('mu_m_episode') && !t._muEp) {
                    t._muEp = true;
                    getEpisode({ id: c.data.id, media_type: 'tv' }, function (e) { var s = el('span', 'card__type-label'); s.textContent = e; t.classList.add('mu-ep'); t.appendChild(s); });
                }
            }
            if (c.muQ) { c.muQ(); c.muQ = null; }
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
    // размер постеров/фонов TMDB (из Applecation)
    function patchImg() {
        var tm = Lampa.Api && Lampa.Api.sources && Lampa.Api.sources.tmdb; if (!tm || tm.__mu) return; tm.__mu = true;
        var orig = tm.img;
        tm.img = function (path, size) {
            var q = on('mu_enabled') ? str('mu_imgq') : 'def';
            if (q !== 'def' && !size) size = posterSize();
            else if (q !== 'def') {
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

    // ---------- Applecation: карточка фильма ----------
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
            '<div class="mu-ap__ratings">' + rate('rate--imdb', 'IMDb') + rate('rate--kp', 'KP') + '</div>' +
            '<div class="mu-ap__dw"><div class="mu-ap__descr"></div></div><div class="mu-ap__info"></div></div>' +
            '<div class="full-start-new__head" style="display:none"></div><div class="full-start-new__details" style="display:none"></div>' +
            '<div class="full-start-new__buttons">' +
            btn('button--play', I.play, '#{title_watch}') + btn('button--book', I.book, '#{settings_input_links}') +
            btn('button--reaction', I.react, '#{title_reactions}') + btn('button--subscribe hide', I.bell, '#{title_subscribe}') +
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
        Lampa.Template.add('mu_overlay',
            '<div class="mu-ov"><div class="mu-ov__bg"></div><div class="mu-ov__content selector"><div class="mu-ov__logo"></div><div class="mu-ov__title">{title}</div>' +
            '<div class="mu-ov__text">{text}</div><div class="mu-ov__details">' +
            '<div><div class="mu-ov__n">#{full_date_of_release}</div><div class="mu-ov__b">{relise}</div></div>' +
            '<div class="mu-budget"><div class="mu-ov__n">#{full_budget}</div><div class="mu-ov__b">{budget}</div></div>' +
            '<div class="mu-countries"><div class="mu-ov__n">#{full_countries}</div><div class="mu-ov__b">{countries}</div></div></div></div></div>');
    }

    function alive(act) { return act && !act.__muDead; }
    function onDestroy(act, fn) { (act.__muClean || (act.__muClean = [])).push(fn); }
    function cleanup(a) {
        if (a.type !== 'destroy' || !a.object || !a.object.activity) return;
        var act = a.object.activity, l = act.__muClean; act.__muClean = null;
        if (l) l.forEach(function (f) { try { f(); } catch (e) {} });
    }
    // фон активен только когда карточка на экране
    function onScreen(act) {
        try {
            if (document.hidden) return false;
            if (Lampa.Player && Lampa.Player.opened && Lampa.Player.opened()) return false;
            var a = Lampa.Activity.active(); return !a || !a.activity || a.activity === act;
        } catch (e) { return true; }
    }
    function setOp(e, v, tr) { if (tr) e.style.transition = tr; e.style.setProperty('opacity', String(v), 'important'); }
    function whenBg(act, cb) {
        var $b = act.render().find('.full-start__background:not(.mu-ap__overlay)');
        if (!$b.length || $b.hasClass('mu-shown')) return cb();
        var n = 0, t = setInterval(function () {
            n++; if (!alive(act)) return clearInterval(t);
            if ($b.hasClass('loaded') || n > 40) { clearInterval(t); setTimeout(function () { if (alive(act)) { $b.addClass('mu-shown'); cb(); } }, 400); }
        }, 50);
    }
    var TW = { ru: ['Фильм', 'Сериал'], uk: ['Фільм', 'Серіал'], en: ['Movie', 'TV Series'], be: ['Фільм', 'Серыял'] };

    function openOverlay(card, logo) {
        var o = buildOverlay(card, logo); if (!o) return;
        setTimeout(function () { o.addClass('show'); }, 10);
        Lampa.Controller.add('mu_descr', {
            toggle: function () { Lampa.Controller.collectionSet(o); Lampa.Controller.collectionFocus(o.find('.mu-ov__content')[0], o); },
            up: function () { o.find('.mu-ov__content')[0].scrollTop -= 160; },
            down: function () { o.find('.mu-ov__content')[0].scrollTop += 160; },
            back: closeOverlay
        });
        o.on('click', closeOverlay);
        Lampa.Controller.toggle('mu_descr');
    }
    function closeOverlay() {
        var o = $('.mu-ov'); if (!o.length) return; o.removeClass('show');
        setTimeout(function () { o.remove(); Lampa.Controller.toggle('content'); }, 300);
    }

    function buildOverlay(card, logo) {
        $('.mu-ov').remove(); if (!card.overview) return null;
        var y = (card.release_date || card.first_air_date || '') + '';
        var rel = y.length > 3 ? Lampa.Utils.parseTime(y).full : (y || Lampa.Lang.translate('player_unknown'));
        var cs = (card.production_countries || []).map(function (c) { var k = 'country_' + c.iso_3166_1.toLowerCase(), t = Lampa.Lang.translate(k); return t !== k ? t : c.name; }).join(', ');
        var o = $(Lampa.Template.get('mu_overlay', { title: '', text: '', relise: rel, budget: '', countries: '' }));
        o.find('.mu-ov__title').text(card.title || card.name || '');
        o.find('.mu-ov__text').text(card.overview);
        if (card.budget) o.find('.mu-budget .mu-ov__b').text('$ ' + Lampa.Utils.numberWithSpaces(card.budget)); else o.find('.mu-budget').remove();
        if (cs) o.find('.mu-countries .mu-ov__b').text(cs); else o.find('.mu-countries').remove();
        if (logo) { o.find('.mu-ov__logo').html($('<img alt="">').attr('src', logo)).css('display', 'block'); o.find('.mu-ov__title').css('display', 'none'); }
        $('body').append(o);
        return o;
    }

    function techBadges(card, act) {
        if (!on('mu_ap_badges') || !Lampa.Storage.field('parser_use') || !Lampa.Parser || typeof Lampa.Parser.get !== 'function') return;
        var y = ((card.first_air_date || card.release_date || '0000') + '').slice(0, 4), ot = card.original_title || card.original_name || '', t = card.title || card.name || '';
        var S = { df: ot, df_year: ot + ' ' + y, df_lg: ot + ' ' + t, df_lg_year: ot + ' ' + t + ' ' + y, lg: t, lg_year: t + ' ' + y, lg_df: t + ' ' + ot, lg_df_year: t + ' ' + ot + ' ' + y };
        Lampa.Parser.get({ search: S[Lampa.Storage.field('parse_lang')] || t, movie: card, page: 1 }, function (r) {
            if (!alive(act) || !r || !r.Results || !r.Results.length) return;
            var res = {}, snd = {}, hdr = '', dv = false, dub = false;
            r.Results.forEach(function (x) {
                var f = Array.isArray(x.ffprobe) ? x.ffprobe : null, tl = (x.Title || '').toLowerCase();
                if (f) {
                    var v = f.filter(function (s) { return s.codec_type === 'video'; })[0], ch = 0;
                    if (v) {
                        var h = v.height || 0, w = v.width || 0, L = h >= 2160 || w >= 3840 ? '4K' : h >= 1440 || w >= 2560 ? '2K' : h >= 1080 || w >= 1920 ? 'FHD' : h >= 720 || w >= 1280 ? 'HD' : null;
                        if (L) res[L] = 1;
                        var sd = v.side_data_list || [];
                        if (sd.some(function (s) { return /DOVI|Dolby Vision/.test(s.side_data_type || ''); })) dv = true;
                        if (sd.some(function (s) { return /Mastering display|Content light/.test(s.side_data_type || ''); }) || ['smpte2084', 'arib-std-b67'].indexOf((v.color_transfer || '').toLowerCase()) > -1) hdr = hdr || 'HDR';
                    }
                    f.forEach(function (s) {
                        if (s.codec_type !== 'audio') return; if (s.channels > ch) ch = s.channels;
                        var tg = s.tags || {}, lg = (tg.language || '').toLowerCase(), ti = (tg.title || tg.handler_name || '').toLowerCase();
                        if ((lg === 'rus' || lg === 'ru' || lg === 'russian') && (/dub|дубляж|дублир/.test(ti) || ti === 'd')) dub = true;
                    });
                    if (ch >= 2) snd[ch >= 8 ? '7.1' : ch >= 6 ? '5.1' : ch >= 4 ? '4.0' : '2.0'] = 1;
                }
                if (/dolby vision|dovi|\bdv\b/.test(tl)) dv = true;
                if (tl.indexOf('hdr10+') > -1) hdr = 'HDR10+'; else if (tl.indexOf('hdr10') > -1 && hdr !== 'HDR10+') hdr = 'HDR10'; else if (tl.indexOf('hdr') > -1 && !hdr) hdr = 'HDR';
            });
            var out = [];
            ['4K', '2K', 'FHD', 'HD'].some(function (k) { if (res[k]) { out.push(k); return true; } });
            if (dv) out.push('DV'); if (hdr) out.push(hdr);
            ['7.1', '5.1', '4.0', '2.0'].some(function (k) { if (snd[k]) { out.push(k); return true; } });
            if (dub) out.push('DUB');
            var box = act.render().find('.mu-ap__badges'); if (!box.length || !out.length) return;
            box.html(out.map(function (b) { return '<span class="mu-ap__badge">' + b + '</span>'; }).join('')).addClass('show');
        }, function () {});
    }

    function fillApple(act, $r, card, persons) {
        $r.addClass('mu-apple').toggleClass('mu-poster-high', Lampa.Storage.field('poster_size') === 'w500');
        var $bg = $r.find('.full-start__background');
        if ($bg.length && !$bg.next('.mu-ap__overlay').length) $bg.first().after('<div class="full-start__background loaded mu-ap__overlay"></div>');
        var lang = Lampa.Storage.get('language', 'ru'), tw = TW[lang] || TW.en;
        var parts = [card.name ? tw[1] : tw[0]];
        (card.genres || []).slice(0, 2).forEach(function (g) { parts.push(Lampa.Utils.capitalizeFirstLetter(g.name)); });
        $r.find('.mu-ap__mt').text(parts.join(' \u00b7 '));
        var net = (card.networks && card.networks[0]) || (card.production_companies && card.production_companies[0]);
        if (net && net.logo_path) $r.find('.mu-ap__net').html('<img src="' + Lampa.Api.img(net.logo_path, 'w200') + '" alt="">'); else $r.find('.mu-ap__net').remove();

        var logoUrl = '', overlayOn = on('mu_ap_overlay'), $dw = $r.find('.mu-ap__dw');
        $r.find('.mu-ap__descr').text(card.overview || '');
        $dw.off('hover:enter'); if (overlayOn) $dw.on('hover:enter', function () { openOverlay(card, logoUrl); });

        var info = [], y = (card.release_date || card.first_air_date || '').split('-')[0], th = Lampa.Lang.translate('time_h').replace('.', ''), tm = Lampa.Lang.translate('time_m').replace('.', '');
        if (y) info.push(y);
        if (card.name) {
            if (card.episode_run_time && card.episode_run_time.length) info.push(card.episode_run_time[0] + ' ' + tm);
            var ns = Lampa.Utils.countSeasons(card); if (ns) info.push(ns + ' ' + (lang === 'ru' || lang === 'uk' || lang === 'be' ? 'сез.' : 'seas.'));
        } else if (card.runtime > 0) {
            var hh = Math.floor(card.runtime / 60), mm = card.runtime % 60; info.push(hh > 0 ? hh + ' ' + th + ' ' + mm + ' ' + tm : mm + ' ' + tm);
        }
        $r.find('.mu-ap__info').html(info.join(' \u00b7 ') + '<span class="mu-ap__badges"></span>');

        appleExtras($r, card, persons);

        whenBg(act, function () {
            if (!alive(act)) return;
            $r.find('.mu-ap__meta,.mu-ap__info,.mu-ap__ratings').addClass('show');
            $dw.addClass('show'); if (overlayOn && card.overview) { $dw.addClass('selector'); try { if (Lampa.Controller.enabled().name === 'full_start') Lampa.Controller.collectionAppend($dw); } catch (e) {} }
        });

        // логотип фильма
        var type = card.name ? 'tv' : 'movie';
        $.get(Lampa.TMDB.api(type + '/' + card.id + '/images?api_key=' + Lampa.TMDB.key() + '&include_image_language=' + lang + ',en,null'), function (d) {
            if (!alive(act)) return;
            var order = function (x) { return x.iso_639_1 === lang ? 0 : x.iso_639_1 === 'en' ? 1 : 2; };
            if (d.logos) d.logos.sort(function (a, b) { return order(a) - order(b) || (b.vote_average || 0) - (a.vote_average || 0); });
            var $l = $r.find('.mu-ap__logo'), $t = $r.find('.full-start-new__title');
            if (d.logos && d.logos[0]) {
                var q = str('mu_imgq'), ps = Lampa.Storage.field('poster_size');
                var sz = q === 'low' ? 'w300' : q === 'medium' ? 'w500' : q === 'high' ? 'original' : ({ w200: 'w300', w300: 'w500', w500: 'original' }[ps] || 'w500');
                var url = Lampa.TMDB.image('t/p/' + sz + d.logos[0].file_path), im = new Image();
                im.onload = function () {
                    if (!alive(act)) return; $l.html('<img src="' + url + '" alt="" />');
                    whenBg(act, function () { if (alive(act)) $l.addClass('loaded'); });
                    logoUrl = url;
                };
                im.onerror = function () { if (alive(act)) { $t.show(); $l.addClass('loaded'); } };
                im.src = url;
            } else { $t.show(); whenBg(act, function () { $l.addClass('loaded'); }); }
        }).fail(function () { $r.find('.full-start-new__title').show(); $r.find('.mu-ap__logo').addClass('loaded'); });

        techBadges(card, act);

        // затемнение фона при прокрутке вниз (из Cardify)
        var wrap = $r.find('.mu-ap__left')[0];
        if (wrap && typeof IntersectionObserver !== 'undefined') {
            var io = new IntersectionObserver(function (es) { es.forEach(function (x) { $r.find('.mu-ap__overlay').toggleClass('mu-scrolled', !x.isIntersecting); }); }, { threshold: 0 });
            io.observe(wrap); onDestroy(act, function () { io.disconnect(); });
        }
    }

    function appleExtras($r, card, persons) {
        var lines = [], $info = $r.find('.mu-ap__info');
        function names(a) { return a.map(function (p) { return p.name; }).join(', '); }
        function esc(t) { return $('<i></i>').text(t).html(); }
        if (on('mu_ap_crew') && persons) {
            var dir = (persons.crew || []).filter(function (p) { return p.job === 'Director'; }).slice(0, 2);
            if (!dir.length) dir = (card.created_by || []).slice(0, 2);
            var cast = (persons.cast || []).slice(0, 3);
            if (dir.length) lines.push('Режиссёр: ' + names(dir));
            if (cast.length) lines.push('В ролях: ' + names(cast));
        }
        if (on('mu_ap_end') && !card.name && card.runtime > 0) {
            var d = new Date(Date.now() + card.runtime * 60000), m = d.getMinutes();
            lines.push('Если начать сейчас — конец в ' + d.getHours() + ':' + (m < 10 ? '0' : '') + m);
        }
        var n = card.next_episode_to_air;
        if (on('mu_ap_next') && n && n.air_date) lines.push('Следующая серия S' + n.season_number + ':E' + n.episode_number + ' — ' + n.air_date.split('-').reverse().join('.'));
        if (lines.length) $info.after('<div class="mu-ap__info mu-ap__crew">' + lines.map(esc).join('<br>') + '</div>');
        var ot = card.original_title || card.original_name;
        if (on('mu_ap_orig') && ot && ot !== (card.title || card.name)) $r.find('.mu-ap__meta').before($('<div class="mu-ap__orig"></div>').text(ot));
    }

    // ---------- Cardify: слайдшоу и трейлер на фоне ----------
    function hiresBackdrop(e, $r) {
        var q = str('mu_slide_q'), bg = $r.find('img.full-start__background'), m = e.data && (e.data.movie || e.data.tv) || (e.object && e.object.card), p = m && m.backdrop_path;
        if (!p || !bg.length) return;
        var url = Lampa.TMDB.image('t/p/' + q + p);
        bg[0].onerror = function () { this.onerror = null; this.src = './img/img_broken.svg'; };
        var t = new Image(); t.onload = function () { bg.attr('src', url); }; t.onerror = function () {}; t.src = url;
    }
    function slides(e, $r, act) {
        var m = e.data.movie || e.data.tv || (e.object && e.object.card); if (!m || !m.id) return;
        var type = (e.object && e.object.method === 'tv') || (m.name && !m.title) ? 'tv' : 'movie';
        var lang = Lampa.Storage.field('tmdb_lang') || 'ru', q = str('mu_slide_q'), ms = parseInt(str('mu_slide_time'), 10) || 8000;
        Lampa.Api.sources.tmdb.get(type + '/' + m.id + '/images?include_image_language=' + lang + ',xx,null,en', {}, function (res) {
            if (!res || !res.backdrops || !res.backdrops.length || !alive(act)) return;
            var clean = [], lg = [], oth = [];
            res.backdrops.forEach(function (b) { var l = b.iso_639_1; if (!l || l === 'xx' || l === 'null') clean.push(b); else if (l === lang) lg.push(b); else oth.push(b); });
            var list = clean; if (list.length < 3) list = list.concat(lg);
            if (list.length < 3) { oth.sort(function (a, b) { return (b.vote_average || 0) - (a.vote_average || 0); }); list = list.concat(oth); }
            list = list.slice(0, 15); if (list.length < 2) return;
            var idx = 0, dead = false;
            var fade = parseInt(str('mu_slide_fade'), 10) || 1500, tr = 'opacity ' + fade + 'ms ease-in-out';
            var tm = setInterval(function () {
                if (dead || !alive(act)) return clearInterval(tm);
                if (!onScreen(act)) return;
                idx = (idx + 1) % list.length;
                var url = Lampa.TMDB.image('t/p/' + q + list[idx].file_path), $cur = $r.find('.full-start__background:not(.mu-ap__overlay)').last();
                if (!$cur.length) return;
                var im = new Image();
                im.onload = function () {
                    if (dead || !alive(act)) return;
                    var $n = $cur.clone(); $n.attr('src', url); setOp($n[0], 0, tr); $cur.after($n);
                    void $n[0].offsetHeight; setOp($n[0], 1); setOp($cur[0], 0, tr);
                    setTimeout(function () { $cur.remove(); }, fade + 50);
                };
                im.onerror = function () {}; im.src = url;
            }, ms);
            onDestroy(act, function () { dead = true; clearInterval(tm); });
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
        var paused = false, watch = setInterval(function () {
            if (!player || !player.pauseVideo) return;
            var off = !onScreen(act); if (off === paused) return; paused = off;
            try { player[off ? 'pauseVideo' : 'playVideo'](); } catch (x) {}
        }, 1000);
        onDestroy(act, function () { dead = true; clearInterval(watch); try { if (player) player.destroy(); } catch (x) {} host.remove(); });
    }

    function onFull(e) {
        if (!on('mu_enabled')) return;
        if (e.type === 'start' && appleOn && on('mu_ap_overlay') && e.link && e.link.rows) { var i = e.link.rows.indexOf('description'); if (i > -1) e.link.rows.splice(i, 1); }
        if (e.type !== 'complite') return;
        var act = e.object.activity, $r = act.render(), card = e.data && e.data.movie;
        act.__muDead = false; onDestroy(act, function () { act.__muDead = true; $('.mu-ov').remove(); });
        if (appleOn && card) { try { fillApple(act, $r, card, e.data.persons); } catch (x) { log('apple error', x); } }
        var mode = str('mu_bgmode'); if (mode === 'off' || on('mu_perf')) return;
        try {
            if (card && card.adult) return;
            whenBg(act, function () { if (alive(act)) hiresBackdrop(e, $r); });
            if (mode === 'trailer' && TV && Lampa.Manifest && Lampa.Manifest.app_digital >= 220) { var k = pickVideo(e.data); if (k) return trailerBg(act, k); }
            slides(e, $r, act);
        } catch (x2) { log('background error', x2); }
    }

    // ---------- Search Suggest ----------
    var SG = { scroll: null, els: [], last: null, tm: null, cache: {}, xhr: null, rid: 0, applying: false, q: '', src: null, iq: '', it: 0 };
    var SEARCH_SVG = '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';
    var SG_CSS = [
        '.search__history.hide{display:none!important}',
        '.search__suggests{margin-bottom:.6em;width:100%;box-sizing:border-box;position:relative}.search__suggests.hide{display:none!important}',
        '.search__suggests .scroll{padding-top:.2em!important;padding-bottom:.3em!important}',
        '.search__suggests .scroll__body{display:flex!important;flex-direction:row!important;align-items:center!important}',
        '.mu-sg{display:flex;align-items:center;box-sizing:border-box;background:rgba(221,221,221,.08);border:1px solid rgba(255,255,255,.12);border-radius:.35em;padding:.35em .85em;color:#fff;flex-shrink:0;white-space:nowrap;height:2.6em;margin-right:.6em;transform:none!important;transition:background-color .2s,color .2s;width:calc((100vw - 4.8em)/4);min-width:13em;max-width:25em}',
        '@media screen and (max-width:1199px){.mu-sg{width:calc((100vw - 4.2em)/3);min-width:11em;max-width:22em}}',
        '@media screen and (max-width:768px){.mu-sg{width:calc((100vw - 2.6em)/2);min-width:9.5em;max-width:18em;padding:.3em .6em;height:2.3em}}',
        '.mu-sg__i{display:flex;width:1.15em;height:1.15em;margin-right:.5em;flex-shrink:0;opacity:.75}.mu-sg__i svg{width:100%;height:100%;fill:currentColor}',
        '.mu-sg__t{font-size:1.25em;line-height:1.2;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0;font-weight:500}',
        '.mu-sg.focus{background:#fff!important;color:#000!important;border-color:#fff!important;box-shadow:0 2px 10px rgba(0,0,0,.35)}',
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
        var n = str('mu_suggest_max') + ':' + q.trim().toLowerCase(), c = SG.cache[n];
        if (c && Date.now() - c.t < 900000) return cb(c.items);
        if (SG.xhr) { try { SG.xhr.abort(); } catch (e) {} SG.xhr = null; }
        var id = ++SG.rid;
        SG.xhr = $.ajax({ url: SUGGEST_API + '?q=' + encodeURIComponent(q.trim()) + '&limit=' + str('mu_suggest_max'), dataType: 'json', timeout: 8000,
            success: function (d) { var items = d && d.data ? d.data : []; if (Object.keys(SG.cache).length > 200) SG.cache = {}; SG.cache[n] = { items: items, t: Date.now() }; if (id === SG.rid) cb(items); },
            error: function (x, s) { if (s === 'abort' || id !== SG.rid) return; cb([]); }
        });
    }
    function sgTitle(it) { return (it.title_ru || it.title_en || it.original_title || '').trim(); }
    function sgRender(items) {
        if (!items || !items.length) return sgClear();
        var c = SG.scroll && $('.search__body .search__suggests').length ? $('.search__body .search__suggests') : sgCreate();
        SG.scroll.clear(); sgReset(); SG.els = []; SG.last = null;
        var seen = {}, list = [];
        for (var i = 0; i < items.length && list.length < (parseInt(str('mu_suggest_max'), 10) || 8); i++) { var t = sgTitle(items[i]); if (t && !seen[t.toLowerCase()]) { seen[t.toLowerCase()] = 1; list.push(items[i]); } }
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
        if (!on('mu_enabled') || !on('mu_suggest')) { sgClear(); sgHist(true); return; }
        if (SG.applying) return;
        q = (q || '').trim(); SG.q = q; clearTimeout(SG.tm);
        if (!q.length) { sgHist(true); sgClear(); return; }
        sgHist(false);
        if (q.length < (parseInt(str('mu_suggest_min'), 10) || 3)) return sgClear();
        SG.tm = setTimeout(function () { sgFetch(q, function (items) { if (SG.q === q) sgRender(items); }); }, 180);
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
                    o._muHooked = true; var ou = o.up;
                    o.up = function () { if (sgVisible()) return sgToggle(); if (sgHistHidden()) return Lampa.Controller.toggle('keybord'); if (ou) ou.apply(this, arguments); };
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
    function hookSourcesSafe(s) { try { sgHookSources(s); } catch (e) { log('suggest hook', e); } }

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

    function snapshot() { var r = {}; Object.keys(DEF).forEach(function (k) { if (k !== 'mu_preset') r[k] = get(k); }); return r; }
    function restore(o) {
        var n = 0;
        Object.keys(o || {}).forEach(function (k) {
            var v = o[k], t = typeof v;
            if (k !== 'mu_preset' && DEF.hasOwnProperty(k) && (t === 'string' || t === 'boolean' || t === 'number')) { Lampa.Storage.set(k, v); n++; }
        });
        apply(); refreshSettings(); return n;
    }
    function saveStyle() { Lampa.Storage.set('mu_user_style', snapshot(), true); notify('Ваш стиль сохранён'); }
    function loadStyle() { notify(restore(Lampa.Storage.get('mu_user_style', {})) ? 'Ваш стиль загружен' : 'Сохранённого стиля пока нет'); }
    function exportStyle() {
        var diff = {}, s = snapshot(); Object.keys(s).forEach(function (k) { if (String(s[k]) !== String(DEF[k])) diff[k] = s[k]; });
        var text = JSON.stringify(diff);
        try { Lampa.Utils.copyTextToClipboard(text, function () { notify('Код стиля скопирован'); }, function () { notify(text); }); } catch (e) { notify(text); }
    }
    function importStyle() {
        Lampa.Input.edit({ title: 'Код стиля', value: '', free: true, nosave: true }, function (v) {
            Lampa.Controller.toggle('settings_component'); if (!v) return;
            var o = null; try { o = JSON.parse(v); } catch (e) {}
            var valid = o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(function (k) { return DEF.hasOwnProperty(k); });
            if (!valid) return notify('Неверный код стиля');
            restore(DEF); restore(o); notify('Стиль импортирован');
        });
    }

    function addSettings() {
        Lampa.SettingsApi.addComponent({ component: COMPONENT, name: 'Минимализм', icon: ICON });
        function A(param, field, fn) { Lampa.SettingsApi.addParam({ component: COMPONENT, param: param, field: field, onChange: fn }); }
        function title(n) { A({ type: 'title' }, { name: n }); }
        function trig(k, n, d) { A({ name: k, type: 'trigger', default: DEF[k] }, { name: n, description: d }); }
        function sel(k, n, v, d) { A({ name: k, type: 'select', values: v, default: DEF[k] }, { name: n, description: d }); }
        function button(k, n, d, fn) { A({ name: k, type: 'button' }, { name: n, description: d }, fn); }
        var SHOW3 = { focus: 'При выборе', always: 'Всегда', hide: 'Скрыть' };
        var PCT = { 50: '50%', 70: '70%', 85: '85%', 100: 'Обычный', 120: '120%', 150: '150%', 180: '180%' };

        trig('mu_enabled', 'Минимализм', 'Выключи, чтобы вернуть стандартный вид (карточка фильма и метки — после перезапуска)');
        sel('mu_preset', 'Готовый стиль', { none: 'Выбрать…', minimal: 'Минимализм', cinema: 'Кино', oled: 'OLED чёрный', neon: 'Неон', glass: 'Стекло', fast: 'Быстрый (слабые ТВ)', classic: 'Как в Lampa' }, 'Применяет набор настроек целиком');
        button('mu_reset', 'Сбросить настройки', 'Вернуть значения по умолчанию', resetAll);

        button('mu_save', 'Сохранить мой стиль', 'Запомнить все настройки', saveStyle);
        button('mu_load', 'Загрузить мой стиль', 'Вернуть сохранённое', loadStyle);
        button('mu_export', 'Экспорт стиля', 'Скопировать код настроек', exportStyle);
        button('mu_import', 'Импорт стиля', 'Вставить код настроек', importStyle);
        trig('mu_perf', 'Режим производительности', 'Без анимаций, размытия, теней и слайдшоу');

        title('Общий вид');
        sel('mu_font', 'Шрифт', { def: 'Как в Lampa', system: 'Системный', rounded: 'Округлый', condensed: 'Узкий', serif: 'С засечками' }, 'Зависит от шрифтов устройства');
        trig('mu_glass', 'Стеклянные панели', 'Настройки и окна с размытием');
        trig('mu_vignette', 'Виньетка фона');
        trig('mu_rowbar', 'Акцент у заголовков рядов');
        sel('mu_progress', 'Полоса прогресса', { def: 'Как в Lampa', accent: 'Тонкая, цветом акцента', thick: 'Толстая, цветом акцента' });
        trig('mu_player', 'Оформление плеера');
        trig('mu_torrent', 'Оформление списков торрентов и онлайн');
        sel('mu_night', 'Ночной режим', { off: 'Выключен', auto: 'Авто 22:00–07:00', on: 'Затемнение', warm: 'Тёплый свет' });
        sel('mu_nightlvl', 'Сила ночного режима', { '15': '15%', '25': '25%', '40': '40%', '55': '55%' });
        sel('mu_bg', 'Фон', { def: 'Как в Lampa', graphite: 'Графит', black: 'Чёрный', navy: 'Тёмно-синий', plum: 'Сливовый', forest: 'Хвойный' });
        sel('mu_accent', 'Цвет выделения', { def: 'Белый', blue: 'Синий', green: 'Зелёный', amber: 'Янтарный', red: 'Красный', violet: 'Фиолетовый', cyan: 'Бирюзовый', pink: 'Розовый', gold: 'Золотой', mint: 'Мятный', orange: 'Оранжевый' });
        sel('mu_radius', 'Скругление', { sharp: 'Без скругления', soft: 'Лёгкое', def: 'Как в Lampa', round: 'Сильное' });
        sel('mu_backdrop', 'Фоновая картинка', { def: 'Как в Lampa', dim: 'Приглушить', off: 'Убрать' });
        trig('mu_light', 'Тонкие заголовки');
        sel('mu_motion', 'Анимации', { full: 'Полные', lite: 'Лёгкие', off: 'Выключены' }, 'Если в системе включено «уменьшить анимацию», выключаются сами');
        sel('mu_imgq', 'Качество картинок TMDB', { def: 'Как в Lampa', low: 'Низкое (720p)', medium: 'Среднее (1080p)', high: 'Высокое (оригинал)' }, 'Постеры и фоны. Выше качество — больше трафика');

        title('Метки на постере (Obsidian)');
        trig('mu_meta', 'Метки на постере', 'Название, жанры, рейтинг, качество, год прямо на постере (после перезапуска)');
        trig('mu_m_quality', 'Качество (4K/HD/TS)');
        trig('mu_m_rating', 'Рейтинг');
        trig('mu_m_genres', 'Жанры');
        trig('mu_m_year', 'Год выпуска');
        trig('mu_m_episode', 'Номер последней серии');
        trig('mu_m_color', 'Цветные метки');
        trig('mu_poster', 'Минималистичный постер', 'Постер без текста на картинке');
        trig('mu_noir', 'Нуар', 'Чёрно-белые постеры, цвет при выборе');
        trig('mu_noir_badges', 'Нуар для меток');

        trig('mu_m_progress', 'Прогресс просмотра на постере', 'Для фильмов');
        trig('mu_m_new', 'Метки «Новинка» и «Скоро»');
        trig('mu_m_top', 'Золотая рамка для рейтинга 8+');
        sel('mu_scrim', 'Затемнение под текстом', { light: 'Лёгкое', def: 'Обычное', strong: 'Плотное' });

        title('Карточки');
        sel('mu_style', 'Стиль подписи', { under: 'Под постером', overlay: 'Поверх постера' }, 'Только если метки на постере выключены');
        sel('mu_text', 'Название и жанры', SHOW3);
        sel('mu_delay', 'Задержка появления', { '0': 'Сразу', '120': '0.12 с', '300': '0.3 с', '600': '0.6 с' });
        sel('mu_anim', 'Появление', { rise: 'Всплытие', fade: 'Плавно', none: 'Мгновенно' });
        sel('mu_size', 'Размер текста', { small: 'Мелкий', def: 'Обычный', large: 'Крупный' });
        sel('mu_align', 'Выравнивание', { def: 'Слева', center: 'По центру' });
        sel('mu_vote', 'Рейтинг на постере', SHOW3, 'Без меток на постере');
        sel('mu_votestyle', 'Вид рейтинга', { pill: 'Плашка со звездой', def: 'Как в Lampa' });
        sel('mu_labels', 'Метки (тип, качество)', SHOW3, 'Без меток на постере');
        sel('mu_badges', 'Вид меток', { pill: 'Аккуратные', def: 'Как в Lampa' });
        sel('mu_marks', 'Значки избранного', SHOW3);
        sel('mu_marker', 'Статус просмотра', { always: 'Показывать', hide: 'Скрыть' });
        sel('mu_frame', 'Рамка выбранной', { def: 'Обычная', thin: 'Тонкая', none: 'Без рамки' });
        sel('mu_scale', 'Увеличение выбранной', { none: 'Нет', s: 'Небольшое', m: 'Заметное' });
        trig('mu_glow', 'Тень выбранной');
        trig('mu_holder', 'Заглушка постера');

        sel('mu_cardw', 'Размер карточек в рядах', { xs: 'Очень мелкие', s: 'Мелкие', def: 'Обычные', l: 'Крупные', xl: 'Очень крупные' });
        sel('mu_gap', 'Отступы между карточками', { tight: 'Плотно', def: 'Обычные', wide: 'Свободно' });
        trig('mu_dim', 'Приглушать невыбранные', 'Только на ТВ и компьютере');
        trig('mu_glowacc', 'Неоновое свечение выбранной');
        trig('mu_shine', 'Блик на выбранной');

        title('Страница фильма');
        sel('mu_full', 'Вид страницы', { def: 'Как в Lampa', cinema: 'Поверх фона', apple: 'Apple TV (только ТВ)' }, 'Apple TV — после перезапуска');
        sel('mu_descr', 'Описание', { def: 'Полностью', clamp: '3 строки', hide: 'Скрыть' });
        sel('mu_btn', 'Подписи кнопок', { focus: 'При выборе', always: 'Всегда' });
        sel('mu_btnstyle', 'Вид кнопок', { def: 'Как в Lampa', glass: 'Полупрозрачные' });
        trig('mu_rate', 'Рейтинги');
        trig('mu_tagline', 'Слоган');
        trig('mu_ap_ratings', 'Apple TV: IMDb и КП', 'Рейтинги в карточке Apple TV');
        trig('mu_ap_overlay', 'Apple TV: описание в окне', 'Нажми на описание, чтобы открыть полностью');
        trig('mu_ap_badges', 'Apple TV: бейджи качества', 'Из парсера: 4K, HDR, DV, звук, дубляж');
        sel('mu_ap_logo', 'Размер логотипа', PCT);
        sel('mu_ap_text', 'Размер текста', PCT);

        title('Фон страницы фильма (Cardify)');
        sel('mu_bgmode', 'Режим фона', { off: 'Статичный', slides: 'Слайдшоу', trailer: 'Трейлер без звука' }, 'Трейлер и слайдшоу — для ТВ, после открытия карточки');
        sel('mu_slide_time', 'Интервал слайдов', { '5000': '5 с', '8000': '8 с', '10000': '10 с', '15000': '15 с' });
        sel('mu_slide_q', 'Качество фона', { w780: 'Стандартное', w1280: 'Высокое', original: 'Оригинал' });

        sel('mu_slide_fade', 'Переход слайдов', { '600': 'Быстрый', '1500': 'Плавный', '3000': 'Медленный' });
        trig('mu_kenburns', 'Apple TV: живой фон', 'Медленное приближение кадра');
        sel('mu_ap_lines', 'Apple TV: строк описания', { '2': '2', '3': '3', '4': '4', '6': '6' });
        trig('mu_ap_crew', 'Apple TV: режиссёр и актёры');
        trig('mu_ap_end', 'Apple TV: время окончания');
        trig('mu_ap_next', 'Apple TV: следующая серия');
        trig('mu_ap_orig', 'Apple TV: оригинальное название');

        title('Поиск');
        trig('mu_suggest', 'Подсказки поиска', 'Показывать варианты при вводе');
        sel('mu_suggest_min', 'Минимум символов', { '2': '2', '3': '3', '4': '4' });

        sel('mu_suggest_max', 'Количество подсказок', { '4': '4', '8': '8', '12': '12' });

        title('Меню и шапка');
        sel('mu_menu', 'Стиль меню', { def: 'Как в Lampa', min: 'Минимальный' });
        trig('mu_logo', 'Логотип'); trig('mu_clock', 'Часы'); trig('mu_head_dim', 'Приглушать иконки шапки');

        title('Данные');
        button('mu_clear', 'Очистить кэш', 'Качество, постеры, подсказки', function () {
            if (qCache) qCache.clear(); if (pCache) pCache.clear(); SG.cache = {}; notify('Кэш очищен');
        });
    }

    // ---------- запуск ----------
    function start() {
        TV = !!(Lampa.Platform && Lampa.Platform.screen && Lampa.Platform.screen('tv'));
        DEF = merge(BASE, { mu_enabled: true, mu_preset: 'none', mu_full: TV ? 'apple' : 'def', mu_bgmode: TV ? 'slides' : 'off', mu_imgq: 'def' });
        appleOn = on('mu_enabled') && TV && str('mu_full') === 'apple';
        qCache = new Cache('mu_quality_cache', 1000, 864e5);
        pCache = new Cache('mu_poster_cache', 2000, 432e5);

        try { addSettings(); } catch (e) { log('settings', e); }
        Lampa.Storage.listener.follow('change', function (e) {
            if (!e || !e.name || String(e.name).indexOf('mu_') !== 0 || /_cache$|^mu_user_style$/.test(e.name)) return;
            if (e.name === 'mu_preset') { var v = str('mu_preset'); if (v !== 'none') applyPreset(v); return; }
            schedule();
        });
        try { patchImg(); } catch (e1) { log('img', e1); }
        if (appleOn) { try { addFullTemplates(); } catch (e2) { appleOn = false; log('templates', e2); } }
        try { addCardTemplate(); hookCards(); } catch (e3) { log('cards', e3); }
        Lampa.Listener.follow('full', onFull);
        Lampa.Listener.follow('activity', cleanup);
        setInterval(night, 300000);
        try { sgInit(); } catch (e4) { log('suggest', e4); }
        try { var mq = window.matchMedia('(prefers-reduced-motion: reduce)'); if (mq.addEventListener) mq.addEventListener('change', schedule); } catch (e5) {}
        apply();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
