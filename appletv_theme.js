/*
 * Apple TV Theme for Lampa
 * Стиль tvOS: стекло (blur), белая "пилюля" фокуса, лифт и подсветка карточек,
 * системный шрифт, крупная типографика, мягкие скругления.
 *
 * Подключение: Настройки → Расширения → добавить плагин → URL до этого файла.
 * Включение/выключение: Настройки → Интерфейс → "Тема Apple TV".
 */
(function () {
    'use strict';

    if (window.appletv_theme_loaded) return;
    window.appletv_theme_loaded = true;

    var STYLE_ID = 'appletv-theme-style';

    var CSS = '\
:root{\
  --atv-bg:#0b0b0d;\
  --atv-glass:rgba(40,40,44,.55);\
  --atv-glass-strong:rgba(28,28,32,.72);\
  --atv-line:rgba(255,255,255,.10);\
  --atv-text:#f5f5f7;\
  --atv-text-dim:rgba(245,245,247,.62);\
  --atv-focus-bg:#f5f5f7;\
  --atv-focus-text:#111113;\
  --atv-radius:1.1em;\
  --atv-ease:cubic-bezier(.22,.8,.24,1);\
}\
\
body.atv, body.atv .wrap, body.atv .wrap__content{\
  background:var(--atv-bg) !important;\
  color:var(--atv-text);\
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","Inter","Helvetica Neue","Segoe UI",Roboto,Arial,sans-serif !important;\
  -webkit-font-smoothing:antialiased;\
  letter-spacing:-.005em;\
}\
\
/* ---------- Боковое меню ---------- */\
body.atv .menu{\
  background:var(--atv-glass-strong) !important;\
  -webkit-backdrop-filter:blur(40px) saturate(180%);\
  backdrop-filter:blur(40px) saturate(180%);\
  border-right:1px solid var(--atv-line);\
  box-shadow:none !important;\
}\
body.atv .menu__list{padding:0 .8em;}\
body.atv .menu__item{\
  border-radius:1em !important;\
  margin:.15em 0;\
  padding:.8em 1em !important;\
  color:var(--atv-text);\
  background:transparent;\
  transition:background .25s var(--atv-ease), color .2s, transform .25s var(--atv-ease);\
}\
body.atv .menu__item .menu__text{font-weight:500;font-size:1.05em;}\
body.atv .menu__item .menu__ico{opacity:.85;}\
body.atv .menu__item.active{background:rgba(255,255,255,.14) !important;}\
body.atv .menu__item.focus,\
body.atv .menu__item.traverse,\
body.atv .menu__item:hover{\
  background:var(--atv-focus-bg) !important;\
  color:var(--atv-focus-text) !important;\
  transform:scale(1.04);\
  box-shadow:0 .6em 1.6em rgba(0,0,0,.45);\
}\
body.atv .menu__item.focus .menu__ico,\
body.atv .menu__item.traverse .menu__ico,\
body.atv .menu__item:hover .menu__ico{filter:invert(1);opacity:1;}\
\
/* ---------- Верхняя панель ---------- */\
body.atv .head{background:transparent !important;}\
body.atv .head__action{\
  border-radius:50% !important;\
  background:rgba(255,255,255,.10);\
  transition:background .2s, transform .25s var(--atv-ease);\
}\
body.atv .head__action.focus,\
body.atv .head__action:hover{\
  background:var(--atv-focus-bg) !important;\
  transform:scale(1.12);\
}\
body.atv .head__action.focus svg,\
body.atv .head__action:hover svg{filter:invert(1);}\
body.atv .head__time{font-weight:600;color:var(--atv-text);}\
\
/* ---------- Заголовки рядов ---------- */\
body.atv .items-line__title{\
  font-size:1.9em;\
  font-weight:700;\
  letter-spacing:-.02em;\
  color:var(--atv-text);\
}\
body.atv .items-line__more{\
  background:rgba(255,255,255,.12) !important;\
  border-radius:2em !important;\
  color:var(--atv-text);\
  font-weight:600;\
  transition:background .2s, color .2s, transform .25s var(--atv-ease);\
}\
body.atv .items-line__more.focus{\
  background:var(--atv-focus-bg) !important;\
  color:var(--atv-focus-text) !important;\
  transform:scale(1.08);\
}\
\
/* ---------- Карточки ---------- */\
body.atv .card{\
  transition:transform .35s var(--atv-ease);\
  will-change:transform;\
}\
body.atv .card__view{\
  border-radius:var(--atv-radius) !important;\
  overflow:hidden;\
  background:#1a1a1d;\
  box-shadow:0 .4em 1.2em rgba(0,0,0,.35);\
  transition:box-shadow .35s var(--atv-ease);\
  position:relative;\
}\
body.atv .card__img{border-radius:var(--atv-radius) !important;}\
/* убираем стандартную белую рамку Lampa */\
body.atv .card.focus .card__view::after,\
body.atv .card:hover .card__view::after{\
  border:none !important;\
  box-shadow:none !important;\
  opacity:0 !important;\
}\
/* блик (specular highlight) как у постеров tvOS */\
body.atv .card__view::before{\
  content:"";\
  position:absolute;inset:0;z-index:2;pointer-events:none;\
  border-radius:inherit;\
  background:linear-gradient(135deg,rgba(255,255,255,.28) 0%,rgba(255,255,255,0) 42%);\
  opacity:0;\
  transition:opacity .35s var(--atv-ease);\
}\
body.atv .card.focus,\
body.atv .card:hover{transform:scale(1.1);z-index:5;}\
body.atv .card.focus .card__view,\
body.atv .card:hover .card__view{\
  box-shadow:0 1.6em 3em rgba(0,0,0,.65), 0 0 0 1px rgba(255,255,255,.18);\
}\
body.atv .card.focus .card__view::before,\
body.atv .card:hover .card__view::before{opacity:1;}\
body.atv .card__title{\
  font-weight:600;\
  color:var(--atv-text);\
  font-size:1.05em;\
}\
body.atv .card__age{color:var(--atv-text-dim);}\
body.atv .card__vote,\
body.atv .card__type,\
body.atv .card__quality{\
  border-radius:.6em !important;\
  background:rgba(20,20,22,.6) !important;\
  -webkit-backdrop-filter:blur(14px);\
  backdrop-filter:blur(14px);\
  color:#fff;\
  font-weight:600;\
}\
\
/* ---------- Страница фильма ---------- */\
body.atv .full-start__background,\
body.atv .full-start-new__background{opacity:1 !important;}\
body.atv .full-start,\
body.atv .full-start-new{position:relative;}\
body.atv .full-start::before,\
body.atv .full-start-new::before{\
  content:"";position:absolute;inset:0;z-index:0;pointer-events:none;\
  background:\
    linear-gradient(90deg,rgba(11,11,13,.88) 0%,rgba(11,11,13,.45) 45%,rgba(11,11,13,0) 75%),\
    linear-gradient(0deg,var(--atv-bg) 0%,rgba(11,11,13,0) 38%);\
}\
body.atv .full-start__title,\
body.atv .full-start-new__title{\
  font-size:3.4em;\
  font-weight:800;\
  letter-spacing:-.03em;\
  line-height:1.05;\
  text-shadow:0 .1em .6em rgba(0,0,0,.5);\
}\
body.atv .full-start__poster,\
body.atv .full-start-new__poster{\
  border-radius:1.2em !important;\
  overflow:hidden;\
  box-shadow:0 1.6em 3.2em rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.12);\
}\
body.atv .full-start__poster img,\
body.atv .full-start-new__poster img{border-radius:1.2em !important;}\
\
/* теги: год, жанр, длительность */\
body.atv .full-start__tag,\
body.atv .full-start-new__tag,\
body.atv .full-start__pg{\
  background:rgba(255,255,255,.12) !important;\
  -webkit-backdrop-filter:blur(16px);\
  backdrop-filter:blur(16px);\
  border-radius:2em !important;\
  padding:.35em .9em !important;\
  color:var(--atv-text);\
  font-weight:500;\
}\
body.atv .full-start__rate{font-weight:700;}\
body.atv .full-start__text,\
body.atv .full-descr__text{\
  color:rgba(245,245,247,.82);\
  line-height:1.5;\
}\
\
/* кнопки: Смотреть / В закладки / Поделиться */\
body.atv .full-start__button,\
body.atv .full-start-new__button,\
body.atv .simple-button{\
  background:var(--atv-glass) !important;\
  -webkit-backdrop-filter:blur(24px) saturate(160%);\
  backdrop-filter:blur(24px) saturate(160%);\
  border-radius:3em !important;\
  color:var(--atv-text);\
  font-weight:600;\
  padding:.85em 1.6em !important;\
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);\
  transition:background .2s, color .2s, transform .3s var(--atv-ease), box-shadow .3s;\
}\
body.atv .full-start__button.focus,\
body.atv .full-start-new__button.focus,\
body.atv .simple-button.focus,\
body.atv .full-start__button:hover,\
body.atv .simple-button:hover{\
  background:var(--atv-focus-bg) !important;\
  color:var(--atv-focus-text) !important;\
  transform:scale(1.08);\
  box-shadow:0 1em 2.2em rgba(0,0,0,.5);\
}\
body.atv .full-start__button.focus svg,\
body.atv .full-start-new__button.focus svg,\
body.atv .simple-button.focus svg{filter:invert(1);}\
\
/* ---------- Настройки, списки, модальные окна ---------- */\
body.atv .settings,\
body.atv .selectbox,\
body.atv .modal__content{\
  background:var(--atv-glass-strong) !important;\
  -webkit-backdrop-filter:blur(40px) saturate(180%);\
  backdrop-filter:blur(40px) saturate(180%);\
}\
body.atv .modal__content{border-radius:1.4em !important;}\
body.atv .settings-folder,\
body.atv .settings-param,\
body.atv .selectbox-item,\
body.atv .torrent-item,\
body.atv .online,\
body.atv .selector.button{\
  border-radius:1em !important;\
  transition:background .2s, color .2s, transform .25s var(--atv-ease);\
}\
body.atv .settings-folder.focus,\
body.atv .settings-param.focus,\
body.atv .selectbox-item.focus,\
body.atv .torrent-item.focus,\
body.atv .online.focus{\
  background:var(--atv-focus-bg) !important;\
  color:var(--atv-focus-text) !important;\
  transform:scale(1.02);\
  box-shadow:0 .8em 2em rgba(0,0,0,.4);\
}\
body.atv .settings-folder.focus *,\
body.atv .settings-param.focus *,\
body.atv .selectbox-item.focus *,\
body.atv .torrent-item.focus *,\
body.atv .online.focus *{color:var(--atv-focus-text) !important;}\
body.atv .settings-folder.focus .settings-folder__icon,\
body.atv .settings-folder.focus svg{filter:invert(1);}\
\
/* ---------- Прокрутка и поиск ---------- */\
body.atv ::-webkit-scrollbar{width:0;height:0;}\
body.atv .search-box,\
body.atv .search__input{\
  border-radius:1em !important;\
  background:rgba(255,255,255,.10) !important;\
}\
\
@media (prefers-reduced-motion:reduce){\
  body.atv *{transition-duration:.01ms !important;}\
}\
';

    function inject() {
        if (document.getElementById(STYLE_ID)) return;
        var style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    function enabled() {
        try {
            var v = Lampa.Storage.field('appletv_enable');
            return v === undefined || v === null ? true : (v === true || v === 'true');
        } catch (e) {
            return true;
        }
    }

    function apply() {
        inject();
        document.body.classList.toggle('atv', enabled());
    }

    function addSettings() {
        try {
            Lampa.SettingsApi.addParam({
                component: 'interface',
                param: {
                    name: 'appletv_enable',
                    type: 'trigger',
                    default: true
                },
                field: {
                    name: 'Тема Apple TV',
                    description: 'Стиль tvOS: стекло, белый фокус, крупные карточки'
                },
                onChange: apply
            });
        } catch (e) {
            /* настройки недоступны — тема просто всегда включена */
        }
    }

    function start() {
        addSettings();
        apply();
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();
