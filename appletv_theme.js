/*!
 * Lampa Apple TV Edition — appletv_theme.js
 * Static (animation-free) tvOS-style theme. Single file, no dependencies.
 * Scope: body.atv #app  (+ body.atv for overlays that Lampa mounts in <body>).
 * The video player is never styled; the theme class is removed while it is open.
 */
(function () {
    'use strict';

    if (window.atv_theme_loaded) return;
    if (typeof Lampa === 'undefined' || !Lampa.Listener) return;
    window.atv_theme_loaded = true;

    var CLS = 'atv', STYLE_ID = 'atv-style', HERO_ID = 'atv-hero', KEY = 'atv_theme';
    var CSS = "body.atv #app,body.atv .modal,body.atv .selectbox,body.atv .noty{font-family:-apple-system,BlinkMacSystemFont,\"SF Pro Display\",\"SF Pro Text\",\"Helvetica Neue\",SegoeUI,\"Segoe UI\",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}body.atv #app .background{background:#000}body.atv #app .background::after{content:\"\";position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;background:linear-gradient(to top,#000 0,rgba(0,0,0,.88) 26%,rgba(0,0,0,0) 62%),linear-gradient(to right,rgba(0,0,0,.78) 0,rgba(0,0,0,0) 58%)}body.atv #app .head::before{content:\"\";position:absolute;left:0;right:0;top:0;height:7em;z-index:-1;pointer-events:none;background:linear-gradient(rgba(0,0,0,.72),rgba(0,0,0,0))}body.atv #app .head__title{font-size:1.6em;font-weight:600;letter-spacing:-.01em}body.atv #app .head__action{background:rgba(255,255,255,.12)}body.atv #app .head__action.focus,body.atv #app .head__action.hover{background:#fff;color:#000}body.atv #app .head__time{color:rgba(235,235,245,.62)}body.atv #app .head__time-now{color:#fff;font-weight:600}body.atv #app .wrap__left{background:linear-gradient(to right,#000 0,rgba(0,0,0,.93) 70%,rgba(0,0,0,0) 100%)}body.atv #app .menu__item{border-radius:.8em;padding:.9em 1.1em;color:rgba(255,255,255,.72)}body.atv #app .menu__item.focus,body.atv #app .menu__item.traverse,body.atv #app .menu__item.hover{background:#fff;color:#000}body.atv #app .menu__text{font-size:1.35em;font-weight:400}body.atv #app .menu__split{border-top-color:rgba(255,255,255,.14)}body.atv #app .items-line__title{font-size:1.9em;font-weight:600;letter-spacing:-.015em;color:#fff}body.atv #app .card__img{border-radius:.6em;background-color:#1c1c1e}body.atv #app .card__title{font-size:1.15em;font-weight:600;line-height:1.25;color:#e5e5ea}body.atv #app .card__age{font-size:.95em;margin-top:.45em;color:#8e8e93}body.atv #app .card.focus .card__title,body.atv #app .card.hover .card__title{color:#fff}body.atv #app .card.focus .card__view::after,body.atv #app .card.hover .card__view::after{top:-.45em;left:-.45em;right:-.45em;bottom:-.45em;border:.2em solid #fff;border-radius:1.05em}body.atv #app .card.hover .card__view::after{border-color:rgba(255,255,255,.5)}body.atv #app .card__icons-inner{background:rgba(0,0,0,.62)}body.atv #app .card-more__box{border-radius:.6em;background:#1c1c1e}body.atv #app .card-more.focus .card-more__box{background:#fff;color:#000}body.atv #app .items-line__more{background:rgba(255,255,255,.12)}body.atv #app .items-line__more.focus{background:#fff;color:#000}#atv-hero{display:none;position:fixed;z-index:9;top:4.8em;left:2.6em;width:62%;pointer-events:none}body.atv.atv-hero-on #atv-hero{display:block}body.atv.menu--always #atv-hero{left:7.6em}body.atv.menu--open #atv-hero,body.atv.settings--open #atv-hero,body.atv.selectbox--open #atv-hero{display:none}#atv-hero .atv-h-meta{font-size:1.2em;font-weight:600;color:rgba(235,235,245,.7);margin-bottom:.4em;line-height:1.3;min-height:1.3em}#atv-hero .atv-h-title{font-size:3.2em;font-weight:700;letter-spacing:-.025em;line-height:1.15;color:#fff;overflow:hidden;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;margin-bottom:.35em}#atv-hero .atv-h-text{font-size:1.15em;line-height:1.45;color:rgba(255,255,255,.82);max-width:44em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}body.atv.atv-home #app .items-line:first-child{margin-top:15em}body.atv #app .full-start-new__poster,body.atv #app .full-start-new__img{border-radius:.7em;background-color:#1c1c1e}body.atv #app .full-start-new__head{color:rgba(235,235,245,.6)}body.atv #app .full-start-new__title{font-weight:700;letter-spacing:-.025em}body.atv #app .full-start-new__tagline{font-weight:500;color:rgba(235,235,245,.7);font-style:italic}body.atv #app .full-start-new__details{color:rgba(235,235,245,.78);font-weight:500}body.atv #app .full-start__rate{background:rgba(255,255,255,.14);border-radius:.5em}body.atv #app .full-start__rate>div:first-child{background:rgba(255,255,255,.16);border-radius:.5em}body.atv #app .full-start__pg,body.atv #app .full-start__status{border-color:rgba(255,255,255,.55);border-radius:.3em;color:rgba(255,255,255,.88)}body.atv #app .full-start__button,body.atv #app .simple-button{background:rgba(255,255,255,.14);border-radius:.8em;font-weight:600}body.atv #app .full-start__button.button--play{background:rgba(255,255,255,.26)}body.atv #app .full-start__button.focus,body.atv #app .simple-button.focus{background:#fff;color:#000}body.atv #app .simple-button--filter>div{background:rgba(255,255,255,.2)}body.atv #app .simple-button--filter.focus>div{background:rgba(0,0,0,.14)}body.atv #app .full-descr__text{font-size:1.35em;line-height:1.6;font-weight:400;color:rgba(255,255,255,.86)}body.atv #app .full-descr__info-name{color:rgba(235,235,245,.55);font-size:1.1em;font-weight:600}body.atv #app .full-descr__info-body{color:#fff}body.atv #app .full-descr__tag{background:rgba(255,255,255,.12);border-radius:.6em}body.atv #app .full-descr__tag.focus{background:#fff;color:#000}body.atv #app .full-person__name{font-weight:600}body.atv #app .full-person__role{color:rgba(235,235,245,.55)}body.atv #app .full-review,body.atv #app .full-review-add{background:#1c1c1e;border-radius:.8em}body.atv #app .full-review.focus,body.atv #app .full-review-add.focus{background:#fff;color:#000}body.atv #app .full-episode__img,body.atv #app .full-episode__img img{border-radius:.7em}body.atv #app .full-episode__img{background-color:#1c1c1e}body.atv #app .card-episode.focus .full-episode::after,body.atv #app .full-episode.focus::after{top:-.45em;left:-.45em;right:-.45em;bottom:-.45em;border:.2em solid #fff;border-radius:1.05em}body.atv #app .season-info{background:#1c1c1e;border-radius:.8em}body.atv #app .season-info__title{font-weight:600}body.atv #app .season-info__head{color:rgba(235,235,245,.6);font-weight:400}body.atv #app .season-info.focus::after,body.atv #app .season-info.hover::after{border-width:.2em;border-radius:1.05em}body.atv #app .season-episode{border-radius:.8em}body.atv #app .torrent-item,body.atv #app .torrent-serial,body.atv #app .torrent-file,body.atv #app .torrent-filter{background:#1c1c1e;border-radius:.8em}body.atv #app .torrent-item__title{font-weight:600}body.atv #app .torrent-item__details{color:rgba(235,235,245,.55)}body.atv #app .torrent-item.focus::after,body.atv #app .torrent-serial.focus::after,body.atv #app .torrent-file.focus::after{border-width:.2em;border-radius:1.05em;top:-.45em;left:-.45em;right:-.45em;bottom:-.45em}body.atv #app .torrent-item.hover{background:#2c2c2e}body.atv #app .explorer-card__title{font-weight:700;letter-spacing:-.02em}body.atv #app .explorer-card__descr,body.atv #app .explorer-card__genres{color:rgba(235,235,245,.7)}body.atv #app .files__title{font-weight:700;letter-spacing:-.02em}body.atv #app .files__title-original{color:rgba(235,235,245,.6)}body.atv #app .search__input{font-weight:700;letter-spacing:-.02em}body.atv #app .search-history-key{background:rgba(255,255,255,.12);border-radius:.6em}body.atv #app .search-history-key.focus{background:#fff;color:#000}body.atv #app .search-source,body.atv #app .search__tab{border-radius:.7em}body.atv #app .search-source.focus{background:#fff;color:#000}body.atv #app .search-source.active{background:rgba(255,255,255,.28);color:#fff}body.atv #app .search-source.active.focus{background:#fff;color:#000}body.atv #app .settings__content,body.atv .selectbox__content{background:#1c1c1e}body.atv #app .settings__title,body.atv .selectbox__title{font-size:2.2em;font-weight:700;letter-spacing:-.02em}body.atv #app .settings-folder.focus,body.atv #app .settings-param.focus{background:#fff;color:#000}body.atv #app .settings-folder__name{font-weight:600}body.atv #app .settings-param__name{font-weight:600}body.atv #app .settings-param__descr{opacity:.6}body.atv #app .settings-param-title{color:rgba(235,235,245,.55);font-weight:600}body.atv #app .settings-param.focus .settings-param__label{background-color:#000!important;color:#fff!important}body.atv .modal{background:rgba(0,0,0,.66)}body.atv .modal__content{background:#1c1c1e;border-radius:1.2em;padding:2em}body.atv .modal__title{font-size:2.1em;font-weight:700;letter-spacing:-.02em}body.atv .modal__button{background:rgba(255,255,255,.14);border-radius:.8em;font-weight:600}body.atv .modal__button.focus{background:#fff;color:#000}body.atv .selectbox-item__title{font-weight:600}body.atv .selectbox-item__subtitle{color:rgba(235,235,245,.6);opacity:1}body.atv .selectbox-item.focus{background:#fff;color:#000}body.atv .selectbox-item.focus .selectbox-item__subtitle{color:rgba(0,0,0,.6)}body.atv .selectbox-item__checkbox{border-color:rgba(255,255,255,.35)}body.atv .selectbox-item.focus .selectbox-item__checkbox{border-color:rgba(0,0,0,.4)}body.atv .noty__body{background:#2c2c2e;color:#fff;border-radius:.9em}body.atv #app .empty__title{font-size:2.4em;font-weight:700;letter-spacing:-.02em}body.atv #app .empty__descr{color:rgba(235,235,245,.6)}body.atv #app .empty-filter__title{font-weight:700}body.atv #app .warning-box{background:#1c1c1e;border-radius:.9em}body.atv #app .info__title{font-weight:700;letter-spacing:-.02em}body.atv #app .info__rate{background:rgba(255,255,255,.12);border-radius:.6em}body.atv #app .watch-history__poster,body.atv #app .watch-history__head{border-radius:.7em}body.atv #app .card .card__view,body.atv #app .card-episode .full-episode,body.atv #app .explorer-card__head-img,body.atv #app .torrent-item,body.atv #app .head .head__action,body.atv #app .menu .menu__item,body.atv #app .full-start__button,body.atv #app .simple-button,body.atv #app .full-descr__tag,body.atv #app .tag-count,body.atv #app .full-review,body.atv #app .full-review-add,body.atv #app .full-person,body.atv #app .full-person .full-person__photo,body.atv #app .settings-folder .settings-folder__icon,body.atv #app .full-start__background,body.atv #app .activity__body,body.atv #app .animate-opacity,body.atv #app .animate-up-content{animation:none!important}body.atv .modal .modal__content,body.atv .selectbox .selectbox__content,body.atv .settings .settings__content{animation:none!important}";

    var inited = false, active = false, hero = null, parts = null, tid = 0;

    function body() { return document.body; }

    function enabled() {
        try { return String(Lampa.Storage.field(KEY)) !== 'false'; } catch (e) { return true; }
    }

    function playerOpen() {
        try { return !!(Lampa.Player && Lampa.Player.opened && Lampa.Player.opened()); } catch (e) { return false; }
    }

    /* ---- CSS ---- */
    function addStyle() {
        if (document.getElementById(STYLE_ID)) return;
        var st = document.createElement('style');
        st.id = STYLE_ID;
        st.appendChild(document.createTextNode(CSS));
        document.head.appendChild(st);
    }

    function removeStyle() {
        var st = document.getElementById(STYLE_ID);
        if (st && st.parentNode) st.parentNode.removeChild(st);
    }

    /* ---- hero block: only data Lampa already put on the focused card ---- */
    function makeHero() {
        var app = document.getElementById('app');
        if (!app || document.getElementById(HERO_ID)) return;
        hero = document.createElement('div');
        hero.id = HERO_ID;
        hero.innerHTML = '<div class="atv-h-meta"></div><div class="atv-h-title"></div><div class="atv-h-text"></div>';
        parts = { meta: hero.childNodes[0], title: hero.childNodes[1], text: hero.childNodes[2] };
        app.appendChild(hero);
    }

    function removeHero() {
        if (hero && hero.parentNode) hero.parentNode.removeChild(hero);
        hero = parts = null;
    }

    function heroOn(on) { body().classList.toggle('atv-hero-on', !!on); }

    function onFocus(e) {
        if (!active || !parts) return;
        var t = e.target, d = t && t.card_data;
        if (!d || !t.closest) return heroOn(false);

        var line = t.closest('.activity--active .items-line');
        if (!line || !line.parentNode || line.parentNode.querySelector('.items-line') !== line) return heroOn(false);

        var date = d.release_date || d.first_air_date || '',
            year = String(date).slice(0, 4),
            rate = parseFloat(d.vote_average),
            meta = [];

        if (year && year !== '0000') meta.push(year);
        if (rate > 0) meta.push('\u2605 ' + rate.toFixed(1));

        parts.meta.textContent = meta.join('  \u00b7  ');
        parts.title.textContent = d.title || d.name || '';
        parts.text.textContent = d.overview || '';
        heroOn(true);
    }

    function syncHome() {
        var a;
        try { a = Lampa.Activity.active(); } catch (e) {}
        var home = !!(a && a.component === 'main');
        body().classList.toggle('atv-home', home && active);
        if (!home) heroOn(false);
    }

    function onActivity(e) {
        if (e && e.type === 'start') syncHome();
    }

    /* ---- player: theme is switched off while it is open ---- */
    function onPlayerStart() { body().classList.remove(CLS, 'atv-home', 'atv-hero-on'); }

    function onPlayerDestroy() {
        clearTimeout(tid);
        tid = setTimeout(function () {
            if (active && !playerOpen()) { body().classList.add(CLS); syncHome(); }
        }, 0);
    }

    /* ---- enable / disable ---- */
    function enable() {
        if (active) return;
        active = true;
        addStyle();
        makeHero();
        document.addEventListener('hover:focus', onFocus, true);
        Lampa.Listener.follow('activity', onActivity);
        if (Lampa.Player && Lampa.Player.listener) {
            Lampa.Player.listener.follow('start', onPlayerStart);
            Lampa.Player.listener.follow('destroy', onPlayerDestroy);
        }
        if (!playerOpen()) { body().classList.add(CLS); syncHome(); }
    }

    function disable() {
        if (!active) return;
        active = false;
        clearTimeout(tid);
        document.removeEventListener('hover:focus', onFocus, true);
        Lampa.Listener.remove('activity', onActivity);
        if (Lampa.Player && Lampa.Player.listener) {
            Lampa.Player.listener.remove('start', onPlayerStart);
            Lampa.Player.listener.remove('destroy', onPlayerDestroy);
        }
        body().classList.remove(CLS, 'atv-home', 'atv-hero-on');
        removeHero();
        removeStyle();
    }

    function apply() { enabled() ? enable() : disable(); }

    /* ---- settings switch (Settings -> Interface) ---- */
    function addSetting() {
        if (!Lampa.SettingsApi) return;
        Lampa.SettingsApi.addParam({
            component: 'interface',
            param: { name: KEY, type: 'trigger', default: true },
            field: { name: 'Apple TV Edition', description: 'Apple TV style theme (no animations, player untouched)' },
            onChange: apply
        });
    }

    function init() {
        if (inited) return;
        inited = true;
        addSetting();
        apply();
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();
