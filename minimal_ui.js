/*!
 * Minimal UI v3.0.0 — плагин для Lampa
 * Премиальный минималистичный редизайн в духе Apple TV / Netflix / Disney+:
 *   карточки (подпись под постером или поверх него), страница фильма («Поверх фона»),
 *   боковое меню, шапка, настройки, окна и списки выбора.
 *
 * Принципы:
 *  - Всё на чистом CSS, без MutationObserver, таймеров и слежения за DOM → не тормозит на слабых ТВ.
 *  - В JS только генерация одного <style> при запуске и при смене настройки (с задержкой 40 мс).
 *  - Выключено → в документе нет ни одного нашего правила (<style> удаляется целиком).
 *  - Системная настройка «уменьшить анимацию» учитывается автоматически.
 *
 * Настройки: Настройки → Минимализм (там же готовые стили и сброс).
 */
(function () {
    'use strict';

    if (typeof Lampa === 'undefined') return;

    var FLAG = 'plugin_minimal_ui_ready';
    if (window[FLAG]) return;
    window[FLAG] = true;

    var STYLE_ID = 'mu-style';
    var COMPONENT = 'minimal_ui';

    function merge(a, b) {
        var r = {}, k;
        for (k in a) if (a.hasOwnProperty(k)) r[k] = a[k];
        for (k in b) if (b.hasOwnProperty(k)) r[k] = b[k];
        return r;
    }

    // ---------- значения и пресеты ----------
    // ключи select — строки, не числа

    var MINIMAL = {
        // общий вид
        mu_bg: 'graphite',    // def | graphite | black
        mu_accent: 'def',     // def (белый) | blue | green | amber | red | violet
        mu_radius: 'soft',    // sharp | soft | def | round
        mu_backdrop: 'dim',   // def | dim | off
        mu_light: true,       // тонкие заголовки
        mu_motion: 'full',    // full | lite | off — общий переключатель анимаций

        // карточки
        mu_style: 'overlay',  // under (подпись под постером) | overlay (поверх постера)
        mu_text: 'focus',     // focus | always | hide
        mu_delay: '120',      // мс до появления текста
        mu_anim: 'rise',      // rise | fade | none
        mu_size: 'def',       // small | def | large
        mu_align: 'def',      // def | center
        mu_vote: 'focus',     // рейтинг на постере
        mu_votestyle: 'pill', // pill | def
        mu_labels: 'focus',   // метки: тип, качество
        mu_badges: 'pill',    // pill | def — оформление меток
        mu_marks: 'always',   // значки избранного: always | focus | hide
        mu_marker: 'always',  // статус просмотра: always | hide
        mu_frame: 'thin',     // def | thin | none
        mu_scale: 's',        // none | s | m
        mu_glow: true,        // тень под выбранной карточкой
        mu_holder: true,      // заглушка под постер

        // меню и шапка
        mu_menu: 'min',       // def | min
        mu_logo: false,
        mu_clock: true,
        mu_head_dim: true,

        // страница фильма
        mu_full: 'def',       // def | cinema (информация поверх фона)
        mu_descr: 'def',      // def | clamp (3 строки) | hide
        mu_btn: 'focus',      // подписи кнопок: focus | always
        mu_btnstyle: 'def',   // def | glass
        mu_rate: true,
        mu_tagline: false
    };

    var PRESETS = {
        minimal: MINIMAL,
        cinema: merge(MINIMAL, { mu_full: 'cinema', mu_descr: 'clamp', mu_btnstyle: 'glass', mu_radius: 'round', mu_text: 'always' }),
        oled: merge(MINIMAL, { mu_bg: 'black', mu_radius: 'sharp', mu_backdrop: 'off', mu_frame: 'none', mu_glow: false }),
        classic: {
            mu_bg: 'def', mu_accent: 'def', mu_radius: 'def', mu_backdrop: 'def', mu_light: false, mu_motion: 'off',
            mu_style: 'under', mu_text: 'always', mu_delay: '0', mu_anim: 'none', mu_size: 'def', mu_align: 'def',
            mu_vote: 'always', mu_votestyle: 'def', mu_labels: 'always', mu_badges: 'def', mu_marks: 'always',
            mu_marker: 'always', mu_frame: 'def', mu_scale: 'none', mu_glow: false, mu_holder: false,
            mu_menu: 'def', mu_logo: true, mu_clock: true, mu_head_dim: false,
            mu_full: 'def', mu_descr: 'def', mu_btn: 'always', mu_btnstyle: 'def', mu_rate: true, mu_tagline: true
        }
    };

    var DEF = merge(MINIMAL, { mu_enabled: true, mu_preset: 'none' });

    var COLORS = { blue: '#4c8dff', green: '#3ddc84', amber: '#ffb300', red: '#ff5252', violet: '#a46bff' };
    // [фон страницы, фон панелей и окон]
    var BG = { graphite: ['#121315', '#18191c'], black: ['#000', '#0a0a0a'] };
    // [постер, элементы управления, окно, рамка выбранной карточки]
    var RADIUS = {
        sharp: ['0', '0', '0', '0'],
        soft: ['.5em', '.4em', '.7em', '1.1em'],
        round: ['1.1em', '1.2em', '1.4em', '1.8em']
    };
    var SCALE = { s: '1.04', m: '1.07' };
    // размеры подписи карточки: [название, год] в em от шрифта карточки
    var SIZES = { small: [0.85, 0.72], def: [1, 0.82], large: [1.2, 1] };

    // элементы, у которых при выборе меняется цвет заливки
    var FOCUSABLE = ['.menu__item', '.settings-folder', '.settings-param', '.selectbox-item',
        '.simple-button', '.full-start__button', '.head__action', '.modal__button'];
    // элементы, у которых меняется скругление
    var CONTROLS = ['.menu__item', '.settings-folder', '.settings-param', '.selectbox-item',
        '.simple-button', '.full-start__button', '.modal__button', '.torrent-item', '.online-prestige'];
    // блок описания на странице фильма (старая и новая вёрстка)
    var DESCR = ['.full-start-new__descr', '.full-start-new__text', '.full-start__text'];

    // обычные карточки: без широких, мелких и карточек файлового проводника
    var OV = '.card:not(.card--wide):not(.card--small):not(.card--explorer)';

    // на телефоне (тач) фокуса нет — там текст и метки не прячем
    var P = 'body:not(.true--mobile) ';

    // ---------- чтение настроек ----------

    function get(key) {
        var v = Lampa.Storage.get(key, DEF[key]);
        return (v === undefined || v === null || v === '') ? DEF[key] : v;
    }
    function str(key) { return String(get(key)); }
    function on(key) { var v = get(key); return v === true || v === 'true'; }

    // ---------- анимации: настройка + системное «уменьшить анимацию» ----------

    function reducedMotion() {
        try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
        catch (e) { return false; }
    }
    function motion() {
        var m = str('mu_motion');
        if (m !== 'full' && m !== 'lite' && m !== 'off') m = 'full';
        return (m !== 'off' && reducedMotion()) ? 'off' : m;
    }

    // ---------- помощники для CSS ----------

    // "A.focus X, A.hover X" для каждого элемента списка
    function foc(list, extra, pre) {
        pre = pre || '';
        var r = [];
        list.forEach(function (s) { r.push(pre + s + '.focus' + extra, pre + s + '.hover' + extra); });
        return r.join(',');
    }
    function each(list, extra, pre) {
        pre = pre || '';
        return list.map(function (s) { return pre + s + extra; }).join(',');
    }

    function idleSel(targets, root) {
        return targets.map(function (t) { return P + root + ' ' + t; }).join(',');
    }
    function activeSel(targets, root) {
        return targets.map(function (t) { return foc([root], ' ' + t, P); }).join(',');
    }

    // прячет элементы карточки и показывает их, когда карточка выбрана
    function reveal(targets, mode, opt) {
        if (mode === 'always') return '';
        var root = opt.root || '.card';
        if (mode === 'hide') return idleSel(targets, root) + '{' + opt.hide + '}';

        var tr = opt.dur
            ? (opt.rise ? 'opacity .12s ease,transform .12s ease' : 'opacity .12s ease')
            : 'opacity 0ms';
        var trOn = opt.rise && opt.dur
            ? 'opacity ' + opt.dur + 'ms ease ' + opt.delay + 'ms,transform ' + opt.dur + 'ms ease ' + opt.delay + 'ms'
            : 'opacity ' + opt.dur + 'ms ease ' + opt.delay + 'ms';

        return idleSel(targets, root) + '{opacity:0;' + (opt.rise ? 'transform:translateY(.4em);' : '') + 'transition:' + tr + '}' +
            activeSel(targets, root) + '{opacity:1;' + (opt.rise ? 'transform:none;' : '') + 'transition:' + trOn + '}';
    }

    // ---------- генерация CSS ----------

    function build() {
        if (!on('mu_enabled')) return '';

        var css = [];
        var acc = COLORS[str('mu_accent')] || null;
        var rad = RADIUS[str('mu_radius')] || null;

        // анимации: общий режим сильнее частных настроек
        var mo = motion();
        var animSet = str('mu_anim');
        var anim = mo === 'off' ? 'none' : (mo === 'lite' && animSet === 'rise' ? 'fade' : animSet);
        var dur = anim === 'none' ? 0 : (mo === 'lite' ? 160 : 260);
        var delay = parseInt(str('mu_delay'), 10) || 0;
        var ro = { rise: anim === 'rise', dur: dur, delay: delay };

        var ovl = str('mu_style') === 'overlay';
        var cinema = str('mu_full') === 'cinema';
        var textMode = str('mu_text');

        // 1. Общий вид: фон, фоновая картинка, шрифт, акцент, скругление
        var bg = BG[str('mu_bg')];
        if (bg) {
            css.push('html,body{background:' + bg[0] + '!important}' +
                '.selectbox__content,.modal__content,.settings__content{background-color:' + bg[1] + '!important}');
        }
        var bd = str('mu_backdrop');
        // в режиме «Поверх фона» картинка нужна яркой — затемнение делает градиент страницы фильма
        if (bd === 'dim' && !cinema) css.push('.background{opacity:.35!important}');
        if (bd === 'off') css.push('.background{opacity:0!important}');

        if (on('mu_light')) {
            css.push('.items-line__title,.full-start__title,.full-start-new__title,.menu__text,.head__title{font-weight:300!important}');
        }
        if (acc) css.push(foc(FOCUSABLE, '') + '{background-color:' + acc + '!important}');

        if (rad) {
            css.push(each(CONTROLS, '') + '{border-radius:' + rad[1] + '!important}');
            css.push('.modal__content{border-radius:' + rad[2] + '!important}');
            css.push('.card .card__view,.card .card__img,.full-start__poster,.full-start-new__poster,' +
                '.full-start__poster img,.full-start-new__poster img{border-radius:' + rad[0] + '!important}');
        }

        // 2. Карточки
        if (on('mu_holder')) {
            // заглушка, пока постер грузится или его нет
            css.push('.card .card__view{background:linear-gradient(145deg,#25272d,#16171b)}');
        }

        var size = str('mu_size');
        var sz = SIZES[size] || SIZES.def;
        var align = str('mu_align') === 'center';

        if (ovl) {
            // подпись поверх постера: название и год внизу, под ними градиент для читаемости
            var aBot = 0.65;                       // отступ года от низа, em карточки
            var tBot = aBot + sz[1] * 1.25 + 0.1;  // отступ названия
            css.push(OV + '{position:relative}');
            css.push(OV + ' .card__title,' + OV + ' .card__age{position:absolute!important;left:0!important;right:0!important;' +
                'margin:0!important;padding:0 .75em!important;box-sizing:border-box;z-index:3;pointer-events:none;' +
                'text-align:' + (align ? 'center' : 'left') + '!important;text-shadow:0 1px 4px rgba(0,0,0,.7)}');
            css.push(OV + ' .card__title{font-size:' + sz[0] + 'em!important;bottom:' + (tBot / sz[0]).toFixed(2) + 'em!important;' +
                'color:#fff!important;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}');
            css.push(OV + ' .card__age{font-size:' + sz[1] + 'em!important;bottom:' + (aBot / sz[1]).toFixed(2) + 'em!important;' +
                'color:rgba(255,255,255,.75)!important;line-height:1.25}');
            css.push(OV + ' .card__view::before{content:"";position:absolute;left:0;right:0;bottom:0;height:55%;z-index:1;' +
                'pointer-events:none;border-radius:inherit;' +
                'background:linear-gradient(to top,rgba(0,0,0,.88),rgba(0,0,0,.45) 55%,rgba(0,0,0,0))}');

            css.push(reveal(['.card__title', '.card__age'], textMode, merge(ro, { root: OV, hide: 'display:none!important' })));
            css.push(reveal(['.card__view::before'], textMode, merge(ro, { root: OV, hide: 'display:none!important', rise: false })));
        } else {
            // подпись под постером (как в Lampa), но появляется у выбранной карточки
            css.push(reveal(['.card__title', '.card__age'], textMode, merge(ro, { hide: 'opacity:0!important' })));
            if (size === 'small') css.push('.card .card__title{font-size:.85em!important}.card .card__age{font-size:.75em!important}');
            if (size === 'large') css.push('.card .card__title{font-size:1.2em!important}.card .card__age{font-size:1em!important}');
            if (align) css.push('.card .card__title,.card .card__age{text-align:center!important}');
        }

        // рейтинг, метки, значки избранного, статус просмотра
        css.push(reveal(['.card__vote'], str('mu_vote'), merge(ro, { hide: 'display:none!important', rise: false })));
        css.push(reveal(['.card__type', '.card__quality'], str('mu_labels'), merge(ro, { hide: 'display:none!important', rise: false })));
        css.push(reveal(['.card__icons'], str('mu_marks'), merge(ro, { hide: 'display:none!important', rise: false })));
        if (str('mu_marker') === 'hide') css.push('.card .card__marker{display:none!important}');

        if (str('mu_votestyle') === 'pill') {
            css.push('.card .card__vote{top:.5em!important;right:.5em!important;border-radius:2em!important;' +
                'padding:.2em .6em!important;background:rgba(0,0,0,.62)!important;color:#fff!important;font-weight:600}');
            css.push('.card .card__vote::before{content:"\\2605";color:#ffc107;margin-right:.3em;font-size:.9em}');
        }
        if (str('mu_badges') === 'pill') {
            css.push('.card .card__type{top:.5em!important;left:.5em!important;border-radius:2em!important;padding:.2em .6em!important}');
            css.push('.card .card__quality{border-radius:.4em!important;padding:.15em .5em!important;font-weight:700}');
        }
        // качество не должно перекрывать подпись поверх постера
        if (ovl) css.push(OV + ' .card__quality{left:auto!important;right:.5em!important;bottom:.55em!important}');
        else if (str('mu_badges') === 'pill') css.push('.card .card__quality{left:.5em!important;bottom:.5em!important}');

        // 3. Рамка, увеличение и тень выбранной карточки
        var frame = str('mu_frame');
        var FR = '.card.focus .card__view::after,.card.hover .card__view::after';
        if (frame === 'none') {
            css.push(FR + '{display:none!important}');
        } else {
            var fp = [];
            if (frame === 'thin') fp.push('border-width:.12em!important');
            if (acc) fp.push('border-color:' + acc + '!important');
            if (rad) fp.push('border-radius:' + rad[3] + '!important');
            if (fp.length) css.push(FR + '{' + fp.join(';') + '}');
        }
        // без рамки выбранную карточку всё равно должно быть видно — добавляем лёгкий масштаб
        var sc = mo === 'full' ? (SCALE[str('mu_scale')] || (frame === 'none' ? '1.06' : null)) : null;
        if (sc) {
            if (ovl) {
                css.push(OV + '{transition:transform .25s ease}');
                css.push(foc([OV], '') + '{transform:scale(' + sc + ')}');
            } else {
                css.push('.card .card__view{transition:transform .25s ease}');
                css.push('.card.focus .card__view,.card.hover .card__view{transform:scale(' + sc + ')}');
            }
        }
        if (on('mu_glow')) {
            css.push('.card.focus .card__view,.card.hover .card__view{box-shadow:0 .5em 1.4em rgba(0,0,0,.5)}');
        }

        // 4. Боковое меню
        if (str('mu_menu') === 'min') {
            css.push('.menu__split{display:none!important}');
            css.push('.menu__item{opacity:.55' + (mo !== 'off' ? ';transition:opacity .2s ease' : '') + '}');
            css.push(foc(['.menu__item'], '') + ',.menu__item.active{opacity:1}');
        }

        // 5. Шапка
        if (!on('mu_clock')) css.push('.head__time{display:none!important}');
        if (!on('mu_logo')) css.push('.head__logo-icon{display:none!important}');
        if (on('mu_head_dim')) {
            css.push('.head__action{opacity:.6' + (mo !== 'off' ? ';transition:opacity .2s ease' : '') + '}');
            css.push(foc(['.head__action'], '') + '{opacity:1}');
        }

        // 6. Страница фильма
        if (cinema) {
            // постер убран, информация лежит поверх фоновой картинки на градиенте
            css.push('.full-start-new__left,.full-start__left{display:none!important}');
            css.push('.full-start-new__right,.full-start__right{width:100%!important;max-width:60em;flex-basis:auto!important}');
            css.push('.full-start-new,.full-start{background:' +
                'linear-gradient(90deg,rgba(0,0,0,.85),rgba(0,0,0,.5) 55%,rgba(0,0,0,0) 85%),' +
                'linear-gradient(0deg,rgba(0,0,0,.6),rgba(0,0,0,0) 40%)}');
            css.push('.full-start-new__title,.full-start__title{font-size:2.6em;line-height:1.1;text-shadow:0 2px 12px rgba(0,0,0,.6)}');
            css.push(each(DESCR, '') + '{text-shadow:0 1px 6px rgba(0,0,0,.7)}');
        }
        var descr = str('mu_descr');
        if (descr === 'clamp') {
            css.push(each(DESCR, '') + '{display:-webkit-box!important;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}');
        }
        if (descr === 'hide') css.push(each(DESCR, '') + '{display:none!important}');

        if (str('mu_btn') === 'focus') {
            if (mo !== 'off') css.push('@keyframes mu-fade{from{opacity:0}to{opacity:1}}');
            css.push(P + '.full-start__button svg+span{display:none!important}');
            css.push(foc(['.full-start__button'], ' svg+span', P) + '{display:inline-block!important' +
                (mo !== 'off' ? ';animation:mu-fade .25s ease' : '') + '}');
        }
        if (str('mu_btnstyle') === 'glass') {
            css.push('.full-start__button{background:rgba(255,255,255,.1)!important' +
                (mo !== 'off' ? ';transition:background-color .2s ease' : '') + '}');
            // выбранная кнопка — как у остальных элементов (акцент или светлая заливка)
            css.push(foc(['.full-start__button'], '') + '{background:' + (acc || '#fff') + '!important;' + (acc ? '' : 'color:#000!important') + '}');
        }
        if (!on('mu_rate')) css.push('.full-start__rate{display:none!important}');
        if (!on('mu_tagline')) css.push('.full--tagline{display:none!important}');

        return css.filter(Boolean).join('\n');
    }

    var lastCss = null;

    function apply() {
        var css = build();
        if (css === lastCss) return;      // ничего не изменилось — не трогаем стили
        lastCss = css;

        var el = document.getElementById(STYLE_ID);
        if (!css) {                       // плагин выключен — убираем всё
            if (el && el.parentNode) el.parentNode.removeChild(el);
            return;
        }
        if (!el) {
            el = document.createElement('style');
            el.id = STYLE_ID;
            document.head.appendChild(el);
        }
        el.textContent = css;
    }

    var timer;
    function schedule() {
        clearTimeout(timer);
        timer = setTimeout(apply, 40);
    }

    // ---------- пресеты и сброс ----------

    function notify(text) { try { Lampa.Noty.show(text); } catch (e) {} }
    function refreshSettings() { setTimeout(function () { try { Lampa.Settings.update(); } catch (e) {} }, 100); }

    function applyPreset(name) {
        var p = PRESETS[name];
        if (!p) return;
        Object.keys(p).forEach(function (k) { Lampa.Storage.set(k, p[k]); });
        Lampa.Storage.set('mu_preset', 'none');
        apply();
        notify('Стиль применён');
        refreshSettings();
    }

    function resetAll() {
        Object.keys(DEF).forEach(function (k) { Lampa.Storage.set(k, DEF[k]); });
        apply();
        notify('Настройки сброшены');
        refreshSettings();
    }

    // ---------- настройки ----------

    var ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<rect x="5" y="3" width="14" height="18" rx="3" stroke="#fff" stroke-width="2"/>' +
        '<path d="M8.5 17h7" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';

    function addSettings() {
        Lampa.SettingsApi.addComponent({ component: COMPONENT, name: 'Минимализм', icon: ICON });

        function title(name) {
            Lampa.SettingsApi.addParam({ component: COMPONENT, param: { type: 'title' }, field: { name: name } });
        }
        function trigger(key, name, descr) {
            Lampa.SettingsApi.addParam({
                component: COMPONENT,
                param: { name: key, type: 'trigger', default: DEF[key] },
                field: { name: name, description: descr }
            });
        }
        function select(key, name, values, descr) {
            Lampa.SettingsApi.addParam({
                component: COMPONENT,
                param: { name: key, type: 'select', values: values, default: DEF[key] },
                field: { name: name, description: descr }
            });
        }
        function button(key, name, descr, fn) {
            Lampa.SettingsApi.addParam({
                component: COMPONENT,
                param: { name: key, type: 'button' },
                field: { name: name, description: descr },
                onChange: fn
            });
        }

        var SHOW3 = { focus: 'При выборе', always: 'Всегда', hide: 'Скрыть' };

        trigger('mu_enabled', 'Минимализм', 'Выключи, чтобы полностью вернуть стандартный вид Lampa');
        select('mu_preset', 'Готовый стиль', {
            none: 'Выбрать…', minimal: 'Минимализм', cinema: 'Кино', oled: 'OLED чёрный', classic: 'Как в Lampa'
        }, 'Применяет набор настроек целиком, потом можно подправить вручную');
        button('mu_reset', 'Сбросить настройки', 'Вернуть значения по умолчанию', resetAll);

        title('Общий вид');
        select('mu_bg', 'Фон', { def: 'Как в Lampa', graphite: 'Графит', black: 'Чёрный' });
        select('mu_accent', 'Цвет выделения', {
            def: 'Белый', blue: 'Синий', green: 'Зелёный', amber: 'Янтарный', red: 'Красный', violet: 'Фиолетовый'
        }, 'Заливка выбранного пункта и рамка карточки');
        select('mu_radius', 'Скругление', { sharp: 'Без скругления', soft: 'Лёгкое', def: 'Как в Lampa', round: 'Сильное' });
        select('mu_backdrop', 'Фоновая картинка', { def: 'Как в Lampa', dim: 'Приглушить', off: 'Убрать' });
        trigger('mu_light', 'Тонкие заголовки', 'Названия рядов, меню и фильма — тонким шрифтом');
        select('mu_motion', 'Анимации', { full: 'Полные', lite: 'Лёгкие', off: 'Выключены' },
            'Лёгкие: без увеличения и всплытия. Если в системе включено «уменьшить анимацию», они выключаются сами');

        title('Карточки');
        select('mu_style', 'Стиль подписи', { under: 'Под постером', overlay: 'Поверх постера' },
            'Поверх постера: название и год на затемнении внизу, без лишней высоты');
        select('mu_text', 'Название и год', SHOW3, 'Когда показывать подпись');
        select('mu_delay', 'Задержка появления', { '0': 'Сразу', '120': '0.12 с', '300': '0.3 с', '600': '0.6 с' },
            'При быстрой прокрутке текст не мелькает');
        select('mu_anim', 'Появление', { rise: 'Всплытие', fade: 'Плавно', none: 'Мгновенно' });
        select('mu_size', 'Размер текста', { small: 'Мелкий', def: 'Обычный', large: 'Крупный' });
        select('mu_align', 'Выравнивание', { def: 'Слева', center: 'По центру' });
        select('mu_vote', 'Рейтинг на постере', SHOW3);
        select('mu_votestyle', 'Вид рейтинга', { pill: 'Плашка со звездой', def: 'Как в Lampa' });
        select('mu_labels', 'Метки (тип, качество)', SHOW3);
        select('mu_badges', 'Вид меток', { pill: 'Аккуратные', def: 'Как в Lampa' });
        select('mu_marks', 'Значки избранного', SHOW3, 'Закладки, «Нравится», «Позже», история');
        select('mu_marker', 'Статус просмотра', { always: 'Показывать', hide: 'Скрыть' }, 'Смотрю, Просмотрено, Брошено и др.');
        select('mu_frame', 'Рамка выбранной', { def: 'Обычная', thin: 'Тонкая', none: 'Без рамки' },
            'Без рамки карточка слегка увеличивается');
        select('mu_scale', 'Увеличение выбранной', { none: 'Нет', s: 'Небольшое', m: 'Заметное' });
        trigger('mu_glow', 'Тень выбранной', 'Мягкая тень под выбранной карточкой');
        trigger('mu_holder', 'Заглушка постера', 'Спокойный тёмный фон, пока картинка грузится');

        title('Боковое меню');
        select('mu_menu', 'Стиль меню', { def: 'Как в Lampa', min: 'Минимальный' },
            'Минимальный: без разделителей, невыбранные пункты приглушены');

        title('Шапка');
        trigger('mu_logo', 'Логотип');
        trigger('mu_clock', 'Часы');
        trigger('mu_head_dim', 'Приглушать иконки', 'Иконки шапки становятся яркими при выборе');

        title('Страница фильма');
        select('mu_full', 'Расположение информации', { def: 'Как в Lampa', cinema: 'Поверх фона' },
            'Поверх фона: без постера, название и описание на затемнении картинки');
        select('mu_descr', 'Описание', { def: 'Полностью', clamp: '3 строки', hide: 'Скрыть' });
        select('mu_btn', 'Подписи кнопок', { focus: 'При выборе', always: 'Всегда' },
            'Кнопки «Смотреть», «Онлайн» и другие: сначала иконка, подпись при выборе');
        select('mu_btnstyle', 'Вид кнопок', { def: 'Как в Lampa', glass: 'Полупрозрачные' });
        trigger('mu_rate', 'Рейтинги');
        trigger('mu_tagline', 'Слоган');
    }

    // ---------- запуск ----------

    function watchMotion() {
        try {
            var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
            if (mq.addEventListener) mq.addEventListener('change', schedule);
            else if (mq.addListener) mq.addListener(schedule);
        } catch (e) {}
    }

    function start() {
        try { addSettings(); } catch (e) { console.log('MinimalUI: settings error', e); }

        Lampa.Storage.listener.follow('change', function (e) {
            if (!e || !e.name || String(e.name).indexOf('mu_') !== 0) return;
            if (e.name === 'mu_preset') {
                var v = str('mu_preset');
                if (v !== 'none') applyPreset(v);
                return;
            }
            schedule();
        });

        watchMotion();
        apply();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
