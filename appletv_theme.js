/*
 * Lampa Apple TV Edition — тема в духе tvOS.
 * Версия 0.1.0, этап 1: технический фундамент.
 *
 * Правила проекта:
 *  - только ES5 (старые WebView на Samsung Tizen);
 *  - каждое CSS-правило начинается с body.atv;
 *  - без анимаций;
 *  - на время работы плеера класс atv снимается с body.
 */
(function () {
    'use strict';

    if (window.lampa_appletv_theme) return;
    if (!window.Lampa || !window.Lampa.Listener) return;

    var VERSION     = '0.1.0';
    var COMPONENT   = 'atv_theme';
    var STORAGE_KEY = 'atv_theme_enabled';
    var STYLE_NAME  = 'atv_theme_style';
    var STYLE_ID    = 'atv-theme-style';
    var BODY_CLASS  = 'atv';

    // На этапе 1 стиль намеренно минимален: он нужен для проверки
    // подключения и отключения. Оформление разделов начинается с этапа 2.
    var CSS = [
        // !important нужен из-за инлайнового фона body в index.html Lampa;
        // :not() сохраняет пользовательскую настройку «чёрный стиль»
        'body.atv{color:#f5f5f7}',
        'body.atv:not(.black--style){background-color:#161618 !important}'
    ].join('\n');

    var started   = false;
    var destroyed = false;
    var playing   = false;

    var api = window.lampa_appletv_theme = {
        version: VERSION,
        enable: function () { setEnabled(true); },
        disable: function () { setEnabled(false); },
        destroy: destroy,
        isActive: function () { return hasBodyClass(); }
    };

    function isEnabled() {
        var value = Lampa.Storage.field(STORAGE_KEY);

        return value !== false && value !== 'false';
    }

    function setEnabled(status) {
        if (destroyed) return;

        Lampa.Storage.set(STORAGE_KEY, status ? 'true' : 'false');

        sync();
    }

    function hasBodyClass() {
        return (' ' + document.body.className + ' ').indexOf(' ' + BODY_CLASS + ' ') >= 0;
    }

    // Единственное место, где меняется класс на body.
    function sync() {
        var active = started && !destroyed && !playing && isEnabled();

        if (active && !hasBodyClass()) document.body.classList.add(BODY_CLASS);
        if (!active && hasBodyClass()) document.body.classList.remove(BODY_CLASS);
    }

    // 'start' и 'ready' приходят до начала воспроизведения (и для IPTV тоже).
    // Подписка на оба события — страховка, если чужой обработчик 'start' упадёт.
    function onPlayerOpen() {
        playing = true;
        sync();
    }

    // 'destroy' приходит при закрытии плеера и перед переключением серии.
    function onPlayerClose() {
        playing = false;
        sync();
    }

    function onStorageChange(event) {
        if (event.name === STORAGE_KEY) sync();
    }

    function addStyle() {
        if (document.getElementById(STYLE_ID)) return;

        Lampa.Template.add(STYLE_NAME, '<style id="' + STYLE_ID + '">' + CSS + '</style>');

        $('body').append(Lampa.Template.get(STYLE_NAME, {}, true));
    }

    function removeStyle() {
        var style = document.getElementById(STYLE_ID);

        if (style && style.parentNode) style.parentNode.removeChild(style);
    }

    function addSettings() {
        Lampa.Lang.add({
            atv_theme_title: { ru: 'Apple TV тема', en: 'Apple TV theme' },
            atv_theme_toggle: { ru: 'Оформление Apple TV', en: 'Apple TV appearance' },
            atv_theme_toggle_descr: {
                ru: 'Выключите, чтобы вернуть стандартный вид Lampa',
                en: 'Turn off to restore the default Lampa look'
            },
            atv_theme_version: { ru: 'Версия', en: 'Version' }
        });

        Lampa.SettingsApi.addComponent({
            component: COMPONENT,
            name: Lampa.Lang.translate('atv_theme_title'),
            icon: '<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">' +
                  '<rect x="2" y="6" width="32" height="21" rx="4" stroke="white" stroke-width="3"/>' +
                  '<rect x="11" y="30" width="14" height="3" rx="1.5" fill="white"/></svg>'
        });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: { name: STORAGE_KEY, type: 'trigger', 'default': true },
            field: {
                name: Lampa.Lang.translate('atv_theme_toggle'),
                description: Lampa.Lang.translate('atv_theme_toggle_descr')
            }
        });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: { name: 'atv_theme_version', type: 'static' },
            field: { name: Lampa.Lang.translate('atv_theme_version') + ' ' + VERSION }
        });
    }

    function removeSettings() {
        Lampa.SettingsApi.removeComponent(COMPONENT);

        // removeComponent не удаляет уже нарисованный пункт меню настроек
        var main = Lampa.Settings.main();

        if (main) main.render().find('[data-component="' + COMPONENT + '"]').remove();
    }

    function unsubscribe() {
        Lampa.Listener.remove('app', onApp);
        Lampa.Player.listener.remove('start', onPlayerOpen);
        Lampa.Player.listener.remove('ready', onPlayerOpen);
        Lampa.Player.listener.remove('destroy', onPlayerClose);
        Lampa.Storage.listener.remove('change', onStorageChange);
    }

    function start() {
        if (started || destroyed) return;

        // Исключение здесь прервало бы обработчики 'app:ready' других плагинов
        try {
            addStyle();
            addSettings();

            Lampa.Player.listener.follow('start', onPlayerOpen);
            Lampa.Player.listener.follow('ready', onPlayerOpen);
            Lampa.Player.listener.follow('destroy', onPlayerClose);
            Lampa.Storage.listener.follow('change', onStorageChange);

            playing = Boolean(Lampa.Player.opened());
            started = true;

            sync();

            console.log('AppleTV theme', 'started', VERSION);
        }
        catch (e) {
            console.log('AppleTV theme', 'start error', e && e.message);

            destroy();
        }
    }

    // Полное отключение без перезапуска приложения
    function destroy() {
        if (destroyed) return;

        destroyed = true;

        // Каждый шаг отдельно: сбой одного не должен мешать остальным
        var steps = [sync, removeStyle, unsubscribe, removeSettings];

        for (var i = 0; i < steps.length; i++) {
            try {
                steps[i]();
            }
            catch (e) {
                console.log('AppleTV theme', 'destroy error', e && e.message);
            }
        }

        window.lampa_appletv_theme = null;
    }

    function onApp(event) {
        if (event.type !== 'ready') return;

        Lampa.Listener.remove('app', onApp);

        start();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', onApp);
})();
