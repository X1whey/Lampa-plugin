/*!
 * Minimal Cards v1.0.0 — плагин для Lampa
 * Минимализм: название, год, рейтинг и метки появляются только у выбранной карточки.
 * Всё работает на чистом CSS (без слежения за DOM), поэтому не тормозит даже на слабых ТВ.
 * Настройки: Настройки → Минимализм
 */
(function () {
    'use strict';

    if (typeof Lampa === 'undefined') return;

    var FLAG = 'plugin_minimal_cards_ready';
    if (window[FLAG]) return;
    window[FLAG] = true;

    var STYLE_ID = 'mc-style';
    var COMPONENT = 'minimal_cards';

    // значения по умолчанию (ключи select — строки, не числа)
    var DEF = {
        mc_enabled: true,
        mc_text: 'focus',   // focus | always | hide
        mc_delay: '150',    // мс до появления текста
        mc_anim: 'rise',    // rise | fade | none
        mc_size: 'def',     // small | def | large
        mc_align: 'def',    // def | center
        mc_vote: 'focus',   // рейтинг на постере
        mc_labels: 'focus', // метки: тип, качество
        mc_radius: 'def',   // sharp | soft | def | round
        mc_frame: 'def',    // def | thin | none
        mc_color: 'def',    // цвет рамки
        mc_scale: 'none'    // none | s | m
    };

    var COLORS = { blue: '#4c8dff', green: '#3ddc84', amber: '#ffb300', red: '#ff5252', violet: '#a46bff' };
    // [радиус постера, радиус рамки вокруг него]
    var RADIUS = { sharp: ['0', '0'], soft: ['.5em', '1.1em'], round: ['1.7em', '2.3em'] };
    var SCALE = { s: '1.04', m: '1.08' };

    // ---------- чтение настроек ----------

    function get(key) {
        var v = Lampa.Storage.get(key, DEF[key]);
        return (v === undefined || v === null || v === '') ? DEF[key] : v;
    }
    function str(key) { return String(get(key)); }
    function on(key) { var v = get(key); return v === true || v === 'true'; }

    // ---------- генерация CSS ----------

    // на телефоне (тач) фокуса нет — там текст не прячем
    var P = 'body:not(.true--mobile) ';

    function idleSel(targets) {
        return targets.map(function (t) { return P + '.card ' + t; }).join(',');
    }
    function activeSel(targets) {
        var r = [];
        targets.forEach(function (t) {
            r.push(P + '.card.focus ' + t, P + '.card.hover ' + t);
        });
        return r.join(',');
    }

    // прячет элементы и показывает их у выбранной карточки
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

    function build() {
        if (!on('mc_enabled')) return '';

        var css = [];
        var anim = str('mc_anim');
        var delay = parseInt(str('mc_delay'), 10) || 0;
        var dur = anim === 'none' ? 0 : 260;

        // 1. Текст под постером
        css.push(reveal(['.card__title', '.card__age'], str('mc_text'), {
            hide: 'opacity:0!important',
            rise: anim === 'rise',
            dur: dur,
            delay: delay
        }));

        // 2. Рейтинг и метки на постере
        css.push(reveal(['.card__vote'], str('mc_vote'), {
            hide: 'display:none!important', rise: false, dur: dur, delay: delay
        }));
        css.push(reveal(['.card__type', '.card__quality'], str('mc_labels'), {
            hide: 'display:none!important', rise: false, dur: dur, delay: delay
        }));

        // 3. Размер и выравнивание текста
        var size = str('mc_size');
        if (size === 'small') css.push('.card .card__title{font-size:.85em!important}.card .card__age{font-size:.75em!important}');
        if (size === 'large') css.push('.card .card__title{font-size:1.2em!important}.card .card__age{font-size:1em!important}');
        if (str('mc_align') === 'center') css.push('.card .card__title,.card .card__age{text-align:center!important}');

        // 4. Скругление постеров
        var r = RADIUS[str('mc_radius')];
        if (r) css.push('.card .card__view,.card .card__img{border-radius:' + r[0] + '!important}');

        // 5. Рамка выбранной карточки
        var frame = str('mc_frame');
        var FR = '.card.focus .card__view::after,.card.hover .card__view::after';
        if (frame === 'none') {
            css.push(FR + '{display:none!important}');
        } else {
            var fp = [];
            if (frame === 'thin') fp.push('border-width:.12em!important');
            if (COLORS[str('mc_color')]) fp.push('border-color:' + COLORS[str('mc_color')] + '!important');
            if (r) fp.push('border-radius:' + r[1] + '!important');
            if (fp.length) css.push(FR + '{' + fp.join(';') + '}');
        }

        // 6. Увеличение выбранной карточки.
        // Без рамки выбранную карточку всё равно должно быть видно — добавляем лёгкий масштаб.
        var sc = SCALE[str('mc_scale')] || (frame === 'none' ? '1.06' : null);
        if (sc) {
            css.push('.card .card__view{transition:transform .25s ease}');
            css.push('.card.focus .card__view,.card.hover .card__view{transform:scale(' + sc + ')}');
        }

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

    // ---------- настройки ----------

    var ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<rect x="5" y="3" width="14" height="18" rx="3" stroke="#fff" stroke-width="2"/>' +
        '<path d="M8.5 17h7" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';

    function reset() {
        Object.keys(DEF).forEach(function (k) { Lampa.Storage.set(k, DEF[k]); });
        apply();
        try { Lampa.Noty.show('Настройки сброшены'); } catch (e) {}
        try { Lampa.Settings.update(); } catch (e) {}
    }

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

        trigger('mc_enabled', 'Минимализм', 'Выключи, чтобы вернуть стандартный вид карточек');

        title('Текст под постером');
        select('mc_text', 'Название и год', { focus: 'При выборе', always: 'Всегда', hide: 'Скрыть' },
            'Когда показывать название и год');
        select('mc_delay', 'Задержка появления', { '0': 'Сразу', '150': '0.15 с', '300': '0.3 с', '600': '0.6 с' },
            'При быстрой прокрутке текст не мелькает');
        select('mc_anim', 'Появление', { rise: 'Всплытие', fade: 'Плавно', none: 'Мгновенно' });
        select('mc_size', 'Размер текста', { small: 'Мелкий', def: 'Обычный', large: 'Крупный' });
        select('mc_align', 'Выравнивание', { def: 'Как в Lampa', center: 'По центру' });

        title('Постер');
        select('mc_vote', 'Рейтинг', { focus: 'При выборе', always: 'Всегда', hide: 'Скрыть' });
        select('mc_labels', 'Метки (тип, качество)', { focus: 'При выборе', always: 'Всегда', hide: 'Скрыть' });
        select('mc_radius', 'Скругление углов', { sharp: 'Без скругления', soft: 'Лёгкое', def: 'Как в Lampa', round: 'Сильное' });

        title('Выбранная карточка');
        select('mc_frame', 'Рамка', { def: 'Обычная', thin: 'Тонкая', none: 'Без рамки' },
            'Без рамки карточка слегка увеличивается');
        select('mc_color', 'Цвет рамки', {
            def: 'Белый', blue: 'Синий', green: 'Зелёный', amber: 'Янтарный', red: 'Красный', violet: 'Фиолетовый'
        });
        select('mc_scale', 'Увеличение', { none: 'Нет', s: 'Небольшое', m: 'Заметное' });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: { name: 'mc_reset', type: 'button' },
            field: { name: 'Сбросить настройки', description: 'Вернуть значения по умолчанию' },
            onChange: reset
        });
    }

    // ---------- запуск ----------

    function start() {
        try { addSettings(); } catch (e) { console.log('MinimalCards: settings error', e); }
        Lampa.Storage.listener.follow('change', function (e) {
            if (e && e.name && String(e.name).indexOf('mc_') === 0) schedule();
        });
        apply();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
