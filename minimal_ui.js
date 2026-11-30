/*!
 * Minimal UI v2.0.0 — плагин для Lampa
 * Минималистичный редизайн всего интерфейса:
 *   карточки, боковое меню, шапка, страница фильма, настройки, окна и списки выбора.
 * Принцип: лишнее скрыто, текст и метки появляются у выбранного элемента.
 * Всё работает на чистом CSS (без слежения за DOM), поэтому не тормозит даже на слабых ТВ.
 * Настройки: Настройки → Минимализм (там же готовые пресеты).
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
        mu_bg: 'graphite',    // def | graphite | black
        mu_accent: 'def',     // def (белый) | blue | green | amber | red | violet
        mu_radius: 'soft',    // sharp | soft | def | round
        mu_backdrop: 'dim',   // def | dim | off
        mu_light: true,       // тонкие заголовки

        mu_text: 'focus',     // focus | always | hide
        mu_delay: '150',      // мс до появления текста
        mu_anim: 'rise',      // rise | fade | none
        mu_size: 'def',       // small | def | large
        mu_align: 'def',      // def | center
        mu_vote: 'focus',     // рейтинг на постере
        mu_labels: 'focus',   // метки: тип, качество
        mu_frame: 'thin',     // def | thin | none
        mu_scale: 's',        // none | s | m

        mu_menu: 'min',       // def | min
        mu_logo: false,       // логотип в шапке
        mu_clock: true,       // часы в шапке
        mu_head_dim: true,    // приглушать иконки шапки

        mu_btn: 'focus',      // подписи кнопок на странице фильма: focus | always
        mu_rate: true,        // рейтинги на странице фильма
        mu_tagline: false     // слоган
    };

    var PRESETS = {
        minimal: MINIMAL,
        oled: merge(MINIMAL, { mu_bg: 'black', mu_radius: 'sharp', mu_backdrop: 'off', mu_frame: 'none' }),
        classic: {
            mu_bg: 'def', mu_accent: 'def', mu_radius: 'def', mu_backdrop: 'def', mu_light: false,
            mu_text: 'always', mu_delay: '0', mu_anim: 'none', mu_size: 'def', mu_align: 'def',
            mu_vote: 'always', mu_labels: 'always', mu_frame: 'def', mu_scale: 'none',
            mu_menu: 'def', mu_logo: true, mu_clock: true, mu_head_dim: false,
            mu_btn: 'always', mu_rate: true, mu_tagline: true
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
        round: ['1.7em', '1.2em', '1.4em', '2.3em']
    };
    var SCALE = { s: '1.04', m: '1.08' };

    // элементы, у которых при выборе меняется цвет заливки
    var FOCUSABLE = ['.menu__item', '.settings-folder', '.settings-param', '.selectbox-item',
        '.simple-button', '.full-start__button', '.head__action', '.modal__button'];
    // элементы, у которых меняется скругление
    var CONTROLS = ['.menu__item', '.settings-folder', '.settings-param', '.selectbox-item',
        '.simple-button', '.full-start__button', '.modal__button', '.torrent-item', '.online-prestige'];

    // на телефоне (тач) фокуса нет — там текст и метки не прячем
    var P = 'body:not(.true--mobile) ';

    // ---------- чтение настроек ----------

    function get(key) {
        var v = Lampa.Storage.get(key, DEF[key]);
        return (v === undefined || v === null || v === '') ? DEF[key] : v;
    }
    function str(key) { return String(get(key)); }
    function on(key) { var v = get(key); return v === true || v === 'true'; }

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

    function idleSel(targets) {
        return targets.map(function (t) { return P + '.card ' + t; }).join(',');
    }
    function activeSel(targets) {
        return targets.map(function (t) { return foc(['.card'], ' ' + t, P); }).join(',');
    }

    // прячет элементы карточки и показывает их, когда карточка выбрана
    function reveal(targets, mode, opt) {
        if (mode === 'always') return '';
        if (mode === 'hide') return idleSel(targets) + '{' + opt.hide + '}';

        var tr = opt.rise ? 'opacity .12s ease,transform .12s ease' : 'opacity .12s ease';
        var trOn = opt.rise
            ? 'opacity ' + opt.dur + 'ms ease ' + opt.delay + 'ms,transform ' + opt.dur + 'ms ease ' + opt.delay + 'ms'
            : 'opacity ' + opt.dur + 'ms ease ' + opt.delay + 'ms';

        return idleSel(targets) + '{opacity:0;' + (opt.rise ? 'transform:translateY(.4em);' : '') + 'transition:' + tr + '}' +
            activeSel(targets) + '{opacity:1;' + (opt.rise ? 'transform:none;' : '') + 'transition:' + trOn + '}';
    }

    // ---------- генерация CSS ----------

    function build() {
        if (!on('mu_enabled')) return '';

        var css = [];
        var acc = COLORS[str('mu_accent')] || null;
        var rad = RADIUS[str('mu_radius')] || null;
        var anim = str('mu_anim');
        var delay = parseInt(str('mu_delay'), 10) || 0;
        var ro = { rise: anim === 'rise', dur: anim === 'none' ? 0 : 260, delay: delay };

        // 1. Общий вид: фон, фоновая картинка, шрифт, акцент, скругление
        var bg = BG[str('mu_bg')];
        if (bg) {
            css.push('html,body{background:' + bg[0] + '!important}' +
                '.selectbox__content,.modal__content,.settings__content{background-color:' + bg[1] + '!important}');
        }
        var bd = str('mu_backdrop');
        if (bd === 'dim') css.push('.background{opacity:.35!important}');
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

        // 2. Карточки: текст, рейтинг и метки появляются у выбранной карточки
        css.push(reveal(['.card__title', '.card__age'], str('mu_text'), merge(ro, { hide: 'opacity:0!important' })));
        css.push(reveal(['.card__vote'], str('mu_vote'), merge(ro, { hide: 'display:none!important', rise: false })));
        css.push(reveal(['.card__type', '.card__quality'], str('mu_labels'), merge(ro, { hide: 'display:none!important', rise: false })));

        var size = str('mu_size');
        if (size === 'small') css.push('.card .card__title{font-size:.85em!important}.card .card__age{font-size:.75em!important}');
        if (size === 'large') css.push('.card .card__title{font-size:1.2em!important}.card .card__age{font-size:1em!important}');
        if (str('mu_align') === 'center') css.push('.card .card__title,.card .card__age{text-align:center!important}');

        // 3. Рамка и увеличение выбранной карточки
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
        var sc = SCALE[str('mu_scale')] || (frame === 'none' ? '1.06' : null);
        if (sc) {
            css.push('.card .card__view{transition:transform .25s ease}');
            css.push('.card.focus .card__view,.card.hover .card__view{transform:scale(' + sc + ')}');
        }

        // 4. Боковое меню
        if (str('mu_menu') === 'min') {
            css.push('.menu__split{display:none!important}');
            css.push('.menu__item{opacity:.55;transition:opacity .2s ease}');
            css.push(foc(['.menu__item'], '') + ',.menu__item.active{opacity:1}');
        }

        // 5. Шапка
        if (!on('mu_clock')) css.push('.head__time{display:none!important}');
        if (!on('mu_logo')) css.push('.head__logo-icon{display:none!important}');
        if (on('mu_head_dim')) {
            css.push('.head__action{opacity:.6;transition:opacity .2s ease}');
            css.push(foc(['.head__action'], '') + '{opacity:1}');
        }

        // 6. Страница фильма
        if (str('mu_btn') === 'focus') {
            css.push('@keyframes mu-fade{from{opacity:0}to{opacity:1}}');
            css.push(P + '.full-start__button svg+span{display:none!important}');
            css.push(foc(['.full-start__button'], ' svg+span', P) + '{display:inline-block!important;animation:mu-fade .25s ease}');
        }
        if (!on('mu_rate')) css.push('.full-start__rate{display:none!important}');
        if (!on('mu_tagline')) css.push('.full--tagline{display:none!important}');

        return css.filter(Boolean).join('\n');
    }

    function apply() {
        var el = document.getElementById(STYLE_ID);
        if (!el) {
            el = document.createElement('style');
            el.id = STYLE_ID;
            document.head.appendChild(el);
        }
        el.textContent = build();
    }

    var timer;
    function schedule() {
        clearTimeout(timer);
        timer = setTimeout(apply, 40);
    }

    // ---------- пресеты ----------

    function applyPreset(name) {
        var p = PRESETS[name];
        if (!p) return;
        Object.keys(p).forEach(function (k) { Lampa.Storage.set(k, p[k]); });
        Lampa.Storage.set('mu_preset', 'none');
        apply();
        try { Lampa.Noty.show('Пресет применён'); } catch (e) {}
        setTimeout(function () { try { Lampa.Settings.update(); } catch (e) {} }, 100);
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

        var SHOW3 = { focus: 'При выборе', always: 'Всегда', hide: 'Скрыть' };

        trigger('mu_enabled', 'Минимализм', 'Выключи, чтобы вернуть стандартный вид Lampa');
        select('mu_preset', 'Готовый стиль', {
            none: 'Выбрать…', minimal: 'Минимализм', oled: 'OLED чёрный', classic: 'Как в Lampa'
        }, 'Применяет набор настроек целиком, потом можно подправить вручную');

        title('Общий вид');
        select('mu_bg', 'Фон', { def: 'Как в Lampa', graphite: 'Графит', black: 'Чёрный' });
        select('mu_accent', 'Цвет выделения', {
            def: 'Белый', blue: 'Синий', green: 'Зелёный', amber: 'Янтарный', red: 'Красный', violet: 'Фиолетовый'
        }, 'Заливка выбранного пункта и рамка карточки');
        select('mu_radius', 'Скругление', { sharp: 'Без скругления', soft: 'Лёгкое', def: 'Как в Lampa', round: 'Сильное' });
        select('mu_backdrop', 'Фоновая картинка', { def: 'Как в Lampa', dim: 'Приглушить', off: 'Убрать' });
        trigger('mu_light', 'Тонкие заголовки', 'Названия рядов, меню и фильма — тонким шрифтом');

        title('Карточки');
        select('mu_text', 'Название и год', SHOW3, 'Когда показывать подпись под постером');
        select('mu_delay', 'Задержка появления', { '0': 'Сразу', '150': '0.15 с', '300': '0.3 с', '600': '0.6 с' },
            'При быстрой прокрутке текст не мелькает');
        select('mu_anim', 'Появление', { rise: 'Всплытие', fade: 'Плавно', none: 'Мгновенно' });
        select('mu_size', 'Размер текста', { small: 'Мелкий', def: 'Обычный', large: 'Крупный' });
        select('mu_align', 'Выравнивание', { def: 'Как в Lampa', center: 'По центру' });
        select('mu_vote', 'Рейтинг на постере', SHOW3);
        select('mu_labels', 'Метки (тип, качество)', SHOW3);
        select('mu_frame', 'Рамка выбранной', { def: 'Обычная', thin: 'Тонкая', none: 'Без рамки' },
            'Без рамки карточка слегка увеличивается');
        select('mu_scale', 'Увеличение выбранной', { none: 'Нет', s: 'Небольшое', m: 'Заметное' });

        title('Боковое меню');
        select('mu_menu', 'Стиль меню', { def: 'Как в Lampa', min: 'Минимальный' },
            'Минимальный: без разделителей, невыбранные пункты приглушены');

        title('Шапка');
        trigger('mu_logo', 'Логотип');
        trigger('mu_clock', 'Часы');
        trigger('mu_head_dim', 'Приглушать иконки', 'Иконки шапки становятся яркими при выборе');

        title('Страница фильма');
        select('mu_btn', 'Подписи кнопок', { focus: 'При выборе', always: 'Всегда' },
            'Кнопки «Смотреть», «Онлайн» и другие: сначала иконка, подпись при выборе');
        trigger('mu_rate', 'Рейтинги');
        trigger('mu_tagline', 'Слоган');
    }

    // ---------- запуск ----------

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

        apply();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
