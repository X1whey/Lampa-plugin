/*!
 * Lampa Apple TV Edition — appletv_theme.js
 * tvOS-style theme with smooth focus/hero transitions. Single file, no dependencies, ES5.
 * Scope: body.atv #app (+ body.atv for .modal/.selectbox/.noty that Lampa mounts in <body>).
 * The video player (<div class="player"> appended to <body>) is never styled;
 * the theme class is removed while Lampa.Player is open and restored on destroy.
 */
(function () {
    'use strict';

    if (window.atv_theme_loaded) return;
    if (typeof Lampa === 'undefined' || !Lampa.Listener) return;
    window.atv_theme_loaded = true;

    var CLS = 'atv', STYLE_ID = 'atv-style', HERO_ID = 'atv-hero', KEY = 'atv_theme';
    var CSS = "body.atv #app,body.atv .modal,body.atv .selectbox,body.atv .noty{font-family:-apple-system,BlinkMacSystemFont,\"SF Pro Display\",\"SF Pro Text\",\"Helvetica Neue\",\"Segoe UI\",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}body.atv #app .background{background:#000}body.atv #app .background::after{content:\"\";position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;background:linear-gradient(to top,#000 0,rgba(0,0,0,.9) 24%,rgba(0,0,0,.2) 60%,rgba(0,0,0,.45) 100%),linear-gradient(to right,rgba(0,0,0,.82) 0,rgba(0,0,0,0) 62%)}body.atv #app .head::before{content:\"\";position:absolute;left:0;right:0;top:0;height:7em;z-index:-1;pointer-events:none;background:linear-gradient(rgba(0,0,0,.72),rgba(0,0,0,0))}body.atv #app .head__title{font-size:1.6em;font-weight:600;letter-spacing:-.01em}body.atv #app .head__action{background:rgba(255,255,255,.14);border-radius:5em}body.atv #app .head__action.focus,body.atv #app .head__action.hover{background:#fff;color:#000}body.atv #app .head__time{color:rgba(235,235,245,.62)}body.atv #app .head__time-now{color:#fff;font-weight:600}body.atv #app .wrap__left{background:linear-gradient(to right,#000 0,rgba(0,0,0,.9) 70%,rgba(0,0,0,0) 100%)}body.atv.menu--open #app .wrap__left{background:rgba(38,38,42,.97);border-radius:0 1.8em 1.8em 0;box-shadow:0 0 0 1px rgba(255,255,255,.06)}body.atv #app .menu__list{padding-left:.8em;padding-right:.8em}body.atv #app .menu__item{border-radius:5em;padding:.85em 1.2em;color:rgba(255,255,255,.78)}body.atv #app .menu__item.focus,body.atv #app .menu__item.traverse,body.atv #app .menu__item.hover{background:#fff;color:#000}body.atv #app .menu__ico{width:2.3em;height:2.3em;padding:.45em;box-sizing:border-box;border-radius:50%;background:rgba(255,255,255,.1);margin-right:1.1em}body.atv #app .menu__ico>img,body.atv #app .menu__ico>svg{width:100%;height:100%}body.atv #app .menu__item.focus .menu__ico,body.atv #app .menu__item.hover .menu__ico,body.atv #app .menu__item.traverse .menu__ico{background:rgba(0,0,0,.09)}body.atv #app .menu__text{font-size:1.35em;font-weight:500}body.atv #app .menu__split{border-top-color:rgba(255,255,255,.14)}body.atv #app .items-line{padding-bottom:2.4em}body.atv #app .items-line__title{font-size:1.8em;font-weight:700;letter-spacing:-.015em;color:#fff}body.atv #app .items-line__more{background:rgba(255,255,255,.14);border-radius:5em;padding:.45em 1.2em}body.atv #app .items-line__more.focus{background:#fff;color:#000}body.atv #app .card__img{border-radius:.9em;background-color:#1c1c1e}body.atv #app .card__title{font-size:1.2em;font-weight:600;line-height:1.25;color:rgba(235,235,245,.72)}body.atv #app .card__age{font-size:.95em;margin-top:.4em;font-weight:500;color:rgba(235,235,245,.5)}body.atv #app .card.focus .card__title,body.atv #app .card.hover .card__title{color:#fff;font-weight:700}body.atv #app .card.focus .card__age,body.atv #app .card.hover .card__age{color:rgba(235,235,245,.85)}body.atv #app .card.focus .card__view{-webkit-transform:scale(1.05);transform:scale(1.05);box-shadow:0 .7em 1.8em rgba(0,0,0,.65);border-radius:.9em}body.atv #app .card.focus .card__view::after,body.atv #app .card.hover .card__view::after{top:-.3em;left:-.3em;right:-.3em;bottom:-.3em;border:.16em solid rgba(255,255,255,.95);border-radius:1.2em}body.atv #app .card.hover .card__view::after{border-color:rgba(255,255,255,.5)}body.atv #app .card__icons-inner{background:rgba(0,0,0,.6);border-radius:5em}body.atv #app .card__vote,body.atv #app .card__quality,body.atv #app .card__type{background:rgba(0,0,0,.66);color:#fff;border-radius:5em;font-weight:700}body.atv #app .card__marker{background:rgba(0,0,0,.66)}body.atv #app .card-more__box{border-radius:.9em;background:#1c1c1e}body.atv #app .card-more.focus .card-more__box{background:#fff;color:#000}#atv-hero{opacity:0;visibility:hidden;-webkit-transition:opacity .3s;transition:opacity .3s;position:fixed;z-index:9;top:4.6em;left:2.6em;width:62%;pointer-events:none}body.atv.atv-hero-on #atv-hero{opacity:1;visibility:visible}#atv-hero.atv-in>div{-webkit-animation:atvIn .35s ease-out both;animation:atvIn .35s ease-out both}#atv-hero.atv-in>div:nth-child(2){-webkit-animation-delay:.04s;animation-delay:.04s}#atv-hero.atv-in>div:nth-child(3){-webkit-animation-delay:.08s;animation-delay:.08s}@-webkit-keyframes atvIn{from{opacity:0;-webkit-transform:translateY(.5em)}to{opacity:1;-webkit-transform:none}}@keyframes atvIn{from{opacity:0;transform:translateY(.5em)}to{opacity:1;transform:none}}body.atv.menu--always #atv-hero{left:7.6em}body.atv.menu--open #atv-hero,body.atv.settings--open #atv-hero,body.atv.selectbox--open #atv-hero{opacity:0;visibility:hidden}#atv-hero .atv-h-rate{display:inline-block;margin-left:.7em;padding:.05em .55em;border-radius:.4em;background:rgba(255,255,255,.2);color:#fff;font-size:.9em;font-weight:700}#atv-hero .atv-h-rate:empty{display:none}#atv-hero .atv-h-meta{font-size:1.25em;font-weight:600;color:rgba(235,235,245,.72);margin-bottom:.4em;line-height:1.3;min-height:1.3em}#atv-hero .atv-h-title{font-size:3.9em;font-weight:800;letter-spacing:-.03em;line-height:1.15;color:#fff;overflow:hidden;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;margin-bottom:.3em;text-shadow:0 .03em .5em rgba(0,0,0,.55)}#atv-hero .atv-h-text{font-size:1.2em;line-height:1.45;color:rgba(255,255,255,.86);max-width:42em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;text-shadow:0 .03em .4em rgba(0,0,0,.6)}body.atv.atv-home #app .items-line:first-child{margin-top:16.5em}body.atv #app .full-start-new__body{min-height:78vh;align-items:flex-end}body.atv #app .full-start-new__left{display:none}body.atv #app .full-start-new__right{width:100%}body.atv #app .full-start-new__title{font-size:4.4em;font-weight:800;letter-spacing:-.03em;text-shadow:0 .03em .5em rgba(0,0,0,.55)}body.atv #app .full-start-new__head{color:rgba(235,235,245,.7);font-weight:600}body.atv #app .full-start-new__tagline{font-weight:500;color:rgba(235,235,245,.78);font-style:italic}body.atv #app .full-start-new__details{color:rgba(235,235,245,.88);font-weight:600;font-size:1.15em;margin-bottom:.9em}body.atv #app .full-start-new__poster,body.atv #app .full-start-new__img{border-radius:.9em;background-color:#1c1c1e}body.atv #app .full-start__rate{background:rgba(255,255,255,.14);border-radius:.6em}body.atv #app .full-start__rate>div:first-child{background:rgba(255,255,255,.16);border-radius:.6em}body.atv #app .full-start__pg,body.atv #app .full-start__status{border-color:rgba(255,255,255,.55);border-radius:.4em;color:rgba(255,255,255,.9)}body.atv #app .full-start__button,body.atv #app .simple-button{background:rgba(255,255,255,.16);border-radius:5em;font-weight:600;padding:.8em 1.8em}body.atv #app .full-start__button.button--play{background:rgba(255,255,255,.3)}body.atv #app .full-start__button.focus,body.atv #app .simple-button.focus{background:#fff;color:#000}body.atv #app .simple-button--filter>div{background:rgba(255,255,255,.2)}body.atv #app .simple-button--filter.focus>div{background:rgba(0,0,0,.14)}body.atv #app .full-descr__text{font-size:1.35em;line-height:1.6;font-weight:400;color:rgba(255,255,255,.88)}body.atv #app .full-descr__info-name{color:rgba(235,235,245,.55);font-size:1.1em;font-weight:600}body.atv #app .full-descr__info-body{color:#fff}body.atv #app .full-descr__tag{background:rgba(255,255,255,.14);border-radius:5em}body.atv #app .full-descr__tag.focus{background:#fff;color:#000}body.atv #app .full-person__name{font-weight:600}body.atv #app .full-person__role{color:rgba(235,235,245,.55)}body.atv #app .full-review,body.atv #app .full-review-add{background:#1c1c1e;border-radius:1em}body.atv #app .full-review.focus,body.atv #app .full-review-add.focus{background:#fff;color:#000}body.atv #app .full-episode__img,body.atv #app .full-episode__img img{border-radius:.9em}body.atv #app .full-episode__img{background-color:#1c1c1e}body.atv #app .card-episode.focus .full-episode::after,body.atv #app .full-episode.focus::after{top:-.4em;left:-.4em;right:-.4em;bottom:-.4em;border:.22em solid #fff;border-radius:1.3em}body.atv #app .season-info{background:#1c1c1e;border-radius:1em}body.atv #app .season-info__title{font-weight:600}body.atv #app .season-info__head{color:rgba(235,235,245,.6);font-weight:400}body.atv #app .season-info.focus::after,body.atv #app .season-info.hover::after{border-width:.22em;border-radius:1.3em}body.atv #app .season-episode{border-radius:1em}body.atv #app .torrent-item,body.atv #app .torrent-serial,body.atv #app .torrent-file,body.atv #app .torrent-filter{background:#1c1c1e;border-radius:1em}body.atv #app .torrent-item__title{font-weight:600}body.atv #app .torrent-item__details{color:rgba(235,235,245,.55)}body.atv #app .torrent-item.focus::after,body.atv #app .torrent-serial.focus::after,body.atv #app .torrent-file.focus::after{border-width:.22em;border-radius:1.3em;top:-.4em;left:-.4em;right:-.4em;bottom:-.4em}body.atv #app .torrent-item.hover{background:#2c2c2e}body.atv #app .explorer-card__title{font-weight:800;letter-spacing:-.02em}body.atv #app .explorer-card__descr,body.atv #app .explorer-card__genres{color:rgba(235,235,245,.72)}body.atv #app .files__title{font-weight:800;letter-spacing:-.02em}body.atv #app .files__title-original{color:rgba(235,235,245,.6)}body.atv #app .search__input{font-weight:700;letter-spacing:-.02em}body.atv #app .search-history-key{background:rgba(255,255,255,.14);border-radius:5em}body.atv #app .search-history-key.focus{background:#fff;color:#000}body.atv #app .search-source{border-radius:5em}body.atv #app .search-source.focus{background:#fff;color:#000}body.atv #app .search-source.active{background:rgba(255,255,255,.28);color:#fff}body.atv #app .search-source.active.focus{background:#fff;color:#000}body.atv #app .settings__content,body.atv .selectbox__content{background:#1c1c1e}body.atv #app .settings__title,body.atv .selectbox__title{font-size:2.2em;font-weight:800;letter-spacing:-.02em}body.atv #app .settings-folder,body.atv #app .settings-param{border-radius:1em}body.atv #app .settings-folder.focus,body.atv #app .settings-param.focus{background:#fff;color:#000}body.atv #app .settings-folder__name,body.atv #app .settings-param__name{font-weight:600}body.atv #app .settings-param__descr{opacity:.6}body.atv #app .settings-param-title{color:rgba(235,235,245,.55);font-weight:600}body.atv #app .settings-param.focus .settings-param__label{background-color:#000!important;color:#fff!important}body.atv .modal{background:rgba(0,0,0,.7)}body.atv .modal__content{background:#1c1c1e;border-radius:1.4em;padding:2em}body.atv .modal__title{font-size:2.1em;font-weight:800;letter-spacing:-.02em}body.atv .modal__button{background:rgba(255,255,255,.16);border-radius:5em;font-weight:600}body.atv .modal__button.focus{background:#fff;color:#000}body.atv .selectbox-item{border-radius:1em}body.atv .selectbox-item__title{font-weight:600}body.atv .selectbox-item__subtitle{color:rgba(235,235,245,.6);opacity:1}body.atv .selectbox-item.focus{background:#fff;color:#000}body.atv .selectbox-item.focus .selectbox-item__subtitle{color:rgba(0,0,0,.6)}body.atv .selectbox-item__checkbox{border-color:rgba(255,255,255,.35)}body.atv .selectbox-item.focus .selectbox-item__checkbox{border-color:rgba(0,0,0,.4)}body.atv .noty__body{background:#2c2c2e;color:#fff;border-radius:5em}body.atv #app .empty__title{font-size:2.4em;font-weight:800;letter-spacing:-.02em}body.atv #app .empty__descr{color:rgba(235,235,245,.6)}body.atv #app .empty-filter__title{font-weight:700}body.atv #app .warning-box{background:#1c1c1e;border-radius:1em}body.atv #app .info__title{font-weight:800;letter-spacing:-.02em}body.atv #app .info__rate{background:rgba(255,255,255,.14);border-radius:.6em}body.atv #app .bookmarks-folder__layer{border-radius:.9em}body.atv #app .card-episode{width:21em}body.atv #app .card-episode .full-episode__body{display:block;padding-top:.7em}body.atv #app .full-episode__num{font-size:.85em;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:rgba(235,235,245,.6);margin-bottom:.25em}body.atv #app .full-episode__name{font-size:1.2em;font-weight:700;line-height:1.25;color:#fff;margin-bottom:.25em}body.atv #app .full-episode__date{font-size:.95em;font-weight:500;color:rgba(235,235,245,.55)}body.atv #app .card-episode.focus .full-episode__img{box-shadow:0 .7em 1.8em rgba(0,0,0,.65)}body.atv #app .head__markers-item{border-radius:5em;background:rgba(255,255,255,.14)}body.atv #app .head__time-week,body.atv #app .head__time-date{color:rgba(235,235,245,.55);font-weight:500}body.atv #app .head__menu-icon{opacity:.95}body.atv #app .head__logo-icon{opacity:.9}body.atv #app .menu__list>li+li{margin-top:.2em}body.atv #app .menu__split{margin-left:1.6em;border-top-width:1px}body.atv #app .menu__item.focus .menu__text,body.atv #app .menu__item.hover .menu__text{font-weight:700}body.atv #app .card--wide .card__title{font-size:1.25em}body.atv #app .card--small .card__title{font-size:1.1em}body.atv #app .card--category .card__title,body.atv #app .card--collection .card__title{font-weight:700;color:#fff}body.atv #app .card--disabled{opacity:.4}body.atv #app .card__vote{font-size:1em;padding:.15em .6em}body.atv #app .card__quality,body.atv #app .card__type{padding:.15em .6em;font-size:.95em}body.atv #app .time-line{background:rgba(255,255,255,.28);border-radius:5em}body.atv #app .time-line>div{background:#fff;border-radius:5em}body.atv #app .card.focus .card__marker{background:rgba(0,0,0,.85)}#atv-hero::before{content:\"\";position:absolute;left:-3em;top:-2em;right:-8em;bottom:-2em;z-index:-1;pointer-events:none;background:linear-gradient(to right,rgba(0,0,0,.55),rgba(0,0,0,0))}body.atv #app .full-start-new{padding-bottom:3em}body.atv #app .full-start-new__rate-line{margin-top:.2em}body.atv #app .full-start__rate{font-weight:700;padding-right:.3em}body.atv #app .full-start__rate .source--name{color:rgba(235,235,245,.62);font-size:.85em;text-transform:uppercase;letter-spacing:.06em;font-weight:600}body.atv #app .full-start-new__reactions{border-radius:5em}body.atv #app .full-start-new__reactions.focus{background:#fff;color:#000}body.atv #app .full-start__button svg{opacity:.95}body.atv #app .full-descr__text{max-width:52em;text-shadow:0 .03em .4em rgba(0,0,0,.5)}body.atv #app .full-descr__info{margin-bottom:1.1em}body.atv #app .full-descr__info-name{text-transform:uppercase;letter-spacing:.07em;font-size:.95em;margin-bottom:.45em}body.atv #app .full-descr__info-body{font-size:1.25em;font-weight:500;line-height:1.35}body.atv #app .full-descr__line-name{font-weight:700;font-size:1.3em;margin-bottom:.7em}body.atv #app .full-descr__tag{font-weight:600;padding:.4em 1em .5em 1em}body.atv #app .full-person{border-radius:5em;padding:.4em 1.8em .4em .4em}body.atv #app .full-person__photo{border-radius:50%;background-color:#2c2c2e;width:6em;height:6em}body.atv #app .full-person__name{font-size:1.35em}body.atv #app .full-person.hover{background:rgba(255,255,255,.2)}body.atv #app .full-person.focus .full-person__role{color:rgba(0,0,0,.6)}body.atv #app .full-review__text{line-height:1.45}body.atv #app .full-review__footer{color:rgba(235,235,245,.55);font-weight:600}body.atv #app .full-review.focus .full-review__footer{color:rgba(0,0,0,.6)}body.atv #app .person-start__img,body.atv #app .company-start__img{border-radius:1.2em}body.atv #app .person-start__name{font-weight:800;letter-spacing:-.025em}body.atv #app .person-start__place{color:rgba(235,235,245,.7);font-weight:400}body.atv #app .person-start__tag{background:rgba(255,255,255,.14);font-weight:600}body.atv #app .company-start__name{font-weight:800;letter-spacing:-.02em}body.atv #app .season-episode{background:rgba(255,255,255,.08);overflow:hidden}body.atv #app .season-episode__img>img{border-radius:.9em}body.atv #app .season-episode__body{padding:1.1em 1.4em}body.atv #app .season-episode__title{font-size:1.5em;font-weight:700;letter-spacing:-.01em}body.atv #app .season-episode__time,body.atv #app .season-episode__info{color:rgba(235,235,245,.6);font-weight:500}body.atv #app .season-episode__quality{border-radius:.4em;font-weight:700}body.atv #app .season-episode__viewed{background:rgba(0,0,0,.6)}body.atv #app .season-episode.focus{background:#fff;color:#000}body.atv #app .season-episode.focus .season-episode__time,body.atv #app .season-episode.focus .season-episode__info{color:rgba(0,0,0,.6)}body.atv #app .season-info__overview{color:rgba(235,235,245,.78)}body.atv #app .torrent-list{padding-top:.4em}body.atv #app .torrent-item{padding:1.1em 1.4em}body.atv #app .torrent-item__title{font-size:1.35em;font-weight:700;letter-spacing:-.01em}body.atv #app .torrent-item__size{border-radius:5em;padding:.25em .8em;font-weight:700}body.atv #app .torrent-item__seeds>span,body.atv #app .torrent-item__grabs>span,body.atv #app .torrent-item__bitrate>span{border-radius:.5em;background:rgba(255,255,255,.18)}body.atv #app .torrent-item.focus .torrent-item__details{color:rgba(0,0,0,.6)}body.atv #app .torrent-item.focus .torrent-item__seeds>span,body.atv #app .torrent-item.focus .torrent-item__grabs>span,body.atv #app .torrent-item.focus .torrent-item__bitrate>span{color:#000;background:rgba(0,0,0,.1)}body.atv #app .torrent-item.focus .torrent-item__size{background:#000;color:#fff}body.atv #app .torrent-serial__title,body.atv #app .torrent-file__title{font-weight:700}body.atv #app .torrent-file__size,body.atv #app .torrent-serial__size{color:rgba(235,235,245,.6)}body.atv #app .torrent-install__title{font-weight:800;letter-spacing:-.02em}body.atv #app .explorer-card__head-img{border-radius:1em;overflow:hidden}body.atv #app .explorer-card__head-rate{background:rgba(255,255,255,.16);border-radius:5em;font-weight:700}body.atv #app .explorer-card__descr{line-height:1.5}body.atv #app .explorer__files-head{padding-bottom:.4em}body.atv #app .filter--sort,body.atv #app .filter--filter,body.atv #app .filter--search,body.atv #app .filter--back{border-radius:5em}body.atv #app .simple-button{height:2.8em;padding-top:.3em;padding-bottom:.3em}body.atv #app .search__input{font-size:2.4em}body.atv #app .search__keypad .simple-keyboard .hg-button{border-radius:.5em;background:rgba(255,255,255,.1)}body.atv #app .search__keypad .simple-keyboard .hg-button.focus,body.atv #app .search__keypad .simple-keyboard .hg-button.hg-activeButton{background:rgba(255,255,255,.38)}body.atv #app .search-box__input{font-weight:700}body.atv #app .settings-input__input,body.atv #app .settings-input__content{font-weight:600}body.atv #app .simple-keyboard .hg-button{border-radius:.5em}body.atv #app .settings__content{background:#1c1c1e;border-radius:1.6em 0 0 1.6em;box-shadow:0 0 0 1px rgba(255,255,255,.06)}body.atv #app .settings__head{padding-bottom:.4em}body.atv #app .settings-folder{padding-top:.9em;padding-bottom:.9em;margin-bottom:.1em}body.atv #app .settings-param{margin-bottom:.1em}body.atv #app .settings-param__value{background:rgba(255,255,255,.12);border-radius:5em;padding:.2em .8em;font-weight:600;color:rgba(235,235,245,.85)}body.atv #app .settings-param.focus .settings-param__value{background:rgba(0,0,0,.1);color:#000}body.atv #app .settings-param.focus .settings-param__descr{opacity:.7}body.atv #app .settings-param__status{border-radius:50%}body.atv #app .settings-param-title{text-transform:uppercase;letter-spacing:.08em;font-size:.95em;padding-top:1.4em}body.atv .modal__head{margin-bottom:1.4em}body.atv .modal__content{box-shadow:0 1.4em 3.2em rgba(0,0,0,.6)}body.atv .modal__body{line-height:1.45;color:rgba(235,235,245,.85)}body.atv .modal__footer{padding-top:1.6em}body.atv .modal__button{padding:1em 1.4em}body.atv .modal-pending__text,body.atv .modal-loading{color:rgba(235,235,245,.7)}body.atv .selectbox__content{border-radius:1.6em 0 0 1.6em;box-shadow:0 0 0 1px rgba(255,255,255,.06)}body.atv .selectbox__head{padding-bottom:.6em}body.atv .selectbox-item{margin:.1em .9em;padding:1.2em 1.5em}body.atv .selectbox-item__title{font-size:1.3em}body.atv .selectbox-item.selected:not(.nomark)::after,body.atv .selectbox-item.picked::after{border-color:#fff}body.atv .selectbox-item.focus.selected:not(.nomark)::after,body.atv .selectbox-item.focus.picked::after{border-color:#000}body.atv .selectbox-item--checked.focus .selectbox-item__checkbox::after{border-color:#000}body.atv .selectbox-item--checked .selectbox-item__checkbox{border-color:#fff}body.atv .selectbox-item--checked.focus .selectbox-item__checkbox{border-color:#000}body.atv .selectbox-item__checkbox{border-radius:50%}body.atv #app .notice{background:#2c2c2e;border-radius:1em}body.atv #app .notice.focus{background:#fff;color:#000}body.atv #app .notice__title{font-weight:700}body.atv #app .notice__time{color:rgba(235,235,245,.5)}body.atv #app .notice.focus .notice__time{color:rgba(0,0,0,.55)}body.atv .noty__body{padding:.9em 1.6em;font-weight:600;box-shadow:0 .6em 1.6em rgba(0,0,0,.5)}body.atv #app .bookmarks-folder__layer{background:#1c1c1e}body.atv #app .bookmarks-folder__body{background:rgba(255,255,255,.08)}body.atv #app .bookmarks-folder__title{font-weight:700}body.atv #app .bookmarks-folder__num{color:rgba(235,235,245,.6)}body.atv #app .watched-history{border-radius:1em;background:rgba(255,255,255,.08)}body.atv #app .watched-history.focus{background:#fff;color:#000}body.atv #app .empty-template__body{background:rgba(255,255,255,.08);border-radius:1em}body.atv #app .warning-box__title{font-weight:700}body.atv #app .warning-box__descr{color:rgba(235,235,245,.7)}body.atv #app .feed-head__title{font-weight:700}body.atv #app .info__title-original{color:rgba(235,235,245,.6)}body.atv #app .info__vote{font-weight:700}body.atv #app .card__view{-webkit-transition:-webkit-transform .22s ease-out,box-shadow .22s ease-out;transition:transform .22s ease-out,box-shadow .22s ease-out;will-change:transform}body.atv #app .card__title,body.atv #app .card__age{-webkit-transition:color .2s;transition:color .2s}body.atv #app .card.focus .card__view{-webkit-transform:scale(1.08);transform:scale(1.08)}body.atv #app .card__view::after{-webkit-transition:opacity .2s;transition:opacity .2s}body.atv #app .menu__item,body.atv #app .head__action,body.atv #app .full-start__button,body.atv #app .simple-button,body.atv #app .full-descr__tag,body.atv #app .full-person,body.atv #app .full-review,body.atv #app .season-episode,body.atv #app .torrent-item,body.atv #app .settings-param,body.atv #app .settings-folder,body.atv #app .search-history-key,body.atv #app .search-source,body.atv #app .items-line__more,body.atv #app .notice,body.atv #app .watched-history,body.atv .selectbox-item,body.atv .modal__button{-webkit-transition:background-color .18s,color .18s;transition:background-color .18s,color .18s}body.atv #app .card-episode .full-episode__img{-webkit-transition:-webkit-transform .22s ease-out,box-shadow .22s ease-out;transition:transform .22s ease-out,box-shadow .22s ease-out}body.atv #app .card-episode.focus .full-episode__img{-webkit-transform:scale(1.05);transform:scale(1.05)}body.atv .modal__content{-webkit-animation:atvPop .25s ease-out both;animation:atvPop .25s ease-out both}body.atv .noty__body{-webkit-animation:atvPop .25s ease-out both;animation:atvPop .25s ease-out both}@-webkit-keyframes atvPop{from{opacity:0;-webkit-transform:scale(.96)}to{opacity:1;-webkit-transform:none}}@keyframes atvPop{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}";

    var GEN = { 28: 'ac', 12: 'ad', 16: 'mv', 35: 'cm', 80: 'cr', 99: 'dc', 18: 'dr', 10751: 'fm', 14: 'fe', 36: 'hi', 27: 'ho', 10402: 'mu', 9648: 'de', 10749: 'md', 878: 'fa', 10770: 'tv', 53: 'tr', 10752: 'mi', 37: 've', 10759: 'aa', 10762: 'ch', 10763: 'nw', 10764: 'rs', 10765: 'hf', 10766: 'op', 10767: 'tc', 10768: 'mp' };
    var inited = false, active = false, hero = null, parts = null, tid = 0, lastId = '';

    function body() { return document.body; }

    function enabled() {
        try { return String(Lampa.Storage.field(KEY)) !== 'false'; } catch (e) { return true; }
    }

    function playerOpen() {
        try { return !!(Lampa.Player && Lampa.Player.opened && Lampa.Player.opened()); } catch (e) { return false; }
    }

    function tr(key, fb) {
        try { var t = Lampa.Lang.translate(key); return t && t !== key ? t : fb; } catch (e) { return fb; }
    }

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

    /* hero: only data Lampa already put on the focused card (card.card_data) */
    function makeHero() {
        var app = document.getElementById('app');
        if (!app || document.getElementById(HERO_ID)) return;
        hero = document.createElement('div');
        hero.id = HERO_ID;
        hero.innerHTML = '<div class="atv-h-meta"><span></span><span class="atv-h-rate"></span></div><div class="atv-h-title"></div><div class="atv-h-text"></div>';
        parts = { meta: hero.childNodes[0].childNodes[0], rate: hero.childNodes[0].childNodes[1], title: hero.childNodes[1], text: hero.childNodes[2] };
        app.appendChild(hero);
    }

    function removeHero() {
        if (hero && hero.parentNode) hero.parentNode.removeChild(hero);
        hero = parts = null;
        lastId = '';
    }

    function heroOn(on) { body().classList.toggle('atv-hero-on', !!on); }

    function onFocus(e) {
        if (!active || !parts) return;
        var t = e.target, d = t && t.card_data;
        if (!d || !t.closest) return heroOn(false);

        var line = t.closest('.activity--active .items-line');
        if (!line || !line.parentNode || line.parentNode.querySelector('.items-line') !== line) return heroOn(false);

        var id = (d.id || '') + '|' + (d.title || d.name || '');
        if (id !== lastId) {
            lastId = id;
            var date = d.release_date || d.first_air_date || '',
                year = String(date).slice(0, 4),
                rate = parseFloat(d.vote_average),
                meta = [];

            if (d.name && !d.title) meta.push(tr('menu_tv', 'Series'));
            else if (d.title) meta.push(tr('menu_movies', 'Movies'));
            var g = d.genre_ids || [], i, k;
            for (i = 0; i < g.length && i < 2; i++) {
                k = GEN[g[i]];
                if (k) meta.push(tr('filter_genre_' + k, ''));
            }
            if (year && year !== '0000') meta.push(year);

            parts.meta.textContent = meta.filter(function (x) { return x; }).join('  \u00b7  ');
            parts.rate.textContent = rate > 0 ? '\u2605 ' + rate.toFixed(1) : '';
            parts.title.textContent = d.title || d.name || '';
            parts.text.textContent = d.overview || '';
            hero.classList.remove('atv-in');
            void hero.offsetWidth;
            hero.classList.add('atv-in');
        }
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

    /* player: theme off while it is open (Lampa.Player.listener start/destroy, Lampa.Player.opened — verified) */
    function onPlayerStart() { body().classList.remove(CLS, 'atv-home', 'atv-hero-on'); }

    function onPlayerDestroy() {
        clearTimeout(tid);
        tid = setTimeout(function () {
            if (active && !playerOpen()) { body().classList.add(CLS); syncHome(); }
        }, 0);
    }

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

    function addSetting() {
        if (!Lampa.SettingsApi) return;
        Lampa.SettingsApi.addParam({
            component: 'interface',
            param: { name: KEY, type: 'trigger', default: true },
            field: { name: 'Apple TV Edition', description: 'Apple TV style theme (smooth animations, player untouched)' },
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
