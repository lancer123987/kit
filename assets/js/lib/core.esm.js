/**========================================================================
 *
 * @description core.esm.js — 前端框架 (Vue / React) 用 ES Module 版
 *
 * 與主線 core.js 同名、同簽章，方便雙邊同步維護。
 * 已有成熟方案者 (debounce、IntersectionObserver 封裝、複製、對話框 …) 不收錄。
 * 所有函式在 import 時不碰瀏覽器 API，僅在呼叫時才存取 (SSR 安全)。
 *
 * ========================================================================*/

/* 是否為開發模式：由建置工具環境變數決定 (Vite / Nuxt 為 import.meta.env.DEV) */
const isDevMode = Boolean(import.meta.env && import.meta.env.DEV);




/**========================================================================
 *
 * @description 訊息封裝
 *
 * ========================================================================*/

/**
 * 開發模式警告訊息
 *
 * @access    public
 *
 * @param     {string}  message   警告訊息內容
 *
 * @return    {void}
 */
export function devWarn(message) {
    if (isDevMode) {
        console.warn(new Error(message));
    }
}


/**
 * 開發模式錯誤訊息
 *
 * @access    public
 *
 * @param     {string}  message   錯誤訊息內容
 *
 * @return    {void}
 */
export function devError(message) {
    if (isDevMode) {
        console.error(new Error(message));
    }
}




/**========================================================================
 *
 * @description 內部工具 (不對外匯出)
 *
 * ========================================================================*/

/**
 * 判斷是否為原生 HTMLElement (SSR 環境安全)
 *
 * @access    private
 *
 * @param     {*}  el   待判斷目標
 *
 * @return    {boolean}
 */
function isElement(el) {
    return 'undefined' !== typeof HTMLElement && el instanceof HTMLElement;
}


/**
 * 防抖動 (僅供 ResizeHandler 使用；一般情境請用 VueUse / ahooks 的對應工具)
 *
 * @access    private
 *
 * @param     {function}  func      預計執行的函式
 * @param     {number}    delay     延遲時間 (毫秒)，預設為 500
 *
 * @return    {function}
 */
function debounce(func, delay = 500) {
    let timer = null;

    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => func.apply(this, args), delay);
    };
}




/**========================================================================
 *
 * @description 數值處理
 *
 * ========================================================================*/

/**
 * 數值限制
 *
 * @access    public
 *
 * @param     {number}  min   最小值
 * @param     {number}  num   目標值
 * @param     {number}  max   最大值
 *
 * @return    {number}
 */
export function clamp(min, num, max) {
    /* 參數型別檢查 */
    if ('number' !== typeof min || 'number' !== typeof num || 'number' !== typeof max) {
        devError('clamp error: All parameters (min, num, max) must be of type number.');
        return NaN;
    }

    /* 邊界邏輯檢查 */
    if (min > max) {
        devError(`clamp error: Minimum value (${min}) cannot be greater than Maximum value (${max}).`);
        return NaN;
    }

    let result = Math.min(Math.max(num, min), max);
    return result;
}




/**========================================================================
 *
 * @description DOM 行為
 *
 * ========================================================================*/

/**
 * 判斷 css sticky 元素是否釘住
 *
 * @access    public
 *
 * @param     {HTMLElement}  el   目標元素
 *
 * @return    {boolean}
 */
export function isSticky(el) {
    if (!isElement(el)) {
        devError('[isSticky] Invalid element: must be an HTMLElement.');
        return false;
    }

    let rect = el.getBoundingClientRect();
    let style = window.getComputedStyle(el);
    let stickyTop = parseInt(style.top, 10) || 0;

    return (rect.top <= stickyTop + 10);
}


/**
 * 滑動展開或收合元素
 *
 * 注意：此函式直接操作 inline style (display / height / padding)，
 * 請勿與框架的 v-show 或 style 綁定同時控制同一個元素。
 *
 * @access    public
 *
 * @param     {HTMLElement}   el                  目標元素
 * @param     {boolean}       isOpen              true 為展開，false 為收合
 * @param     {object}        [options]           選項設定
 * @param     {number}        [options.duration]  動畫時長（毫秒），預設 300
 * @param     {string}        [options.display]   展開時的 display 類型，預設 'block'
 * @param     {Function}      [options.callback]  動畫結束後的 callback
 *
 * @return    {void}
 */
export function slide(el, isOpen, options) {
    if (!isElement(el)) {
        devError('[slide] Invalid element: must be an HTMLElement.');
        return;
    }

    let {
        duration = 300,
        display = 'block',
        callback
    } = options || {};

    /* 若動畫進行中，先凍結當前位置 */
    if ('function' === typeof el._slideStop) {
        el._slideStop();
    }

    /**
     * 動畫結束處理
     *
     * @access    private
     *
     * @param     {TransitionEvent}  e   transitionend 事件
     *
     * @return    {void}
     */
    function onEnd(e) {
        /* 忽略子元素冒泡上來的 transitionend，避免動畫提前結束 */
        if (e && e.target !== el) return;

        if (!isOpen) el.style.display = 'none';

        el.style.transition = '';
        el.style.overflow = '';
        el.style.height = '';
        el.style.paddingTop = '';
        el.style.paddingBottom = '';
        el._slideStop = null;

        el.removeEventListener('transitionend', onEnd);
        if ('function' === typeof callback) callback();
    }

    /**
     * 凍結動畫於當前位置
     *
     * @access    private
     *
     * @return    {void}
     */
    el._slideStop = function () {
        let cs = getComputedStyle(el);
        el.style.height = cs.height;
        el.style.paddingTop = cs.paddingTop;
        el.style.paddingBottom = cs.paddingBottom;
        el.style.transition = '';
        el.style.overflow = '';
        el._slideStop = null;
        el.removeEventListener('transitionend', onEnd);
    };

    el.addEventListener('transitionend', onEnd);

    if (isOpen) {
        el.style.display = display;
        el.style.overflow = 'hidden';

        let computedStyle = getComputedStyle(el);
        let targetPaddingTop = computedStyle.paddingTop;
        let targetPaddingBottom = computedStyle.paddingBottom;
        let boxSizing = computedStyle.boxSizing;

        el.style.paddingTop = '0';
        el.style.paddingBottom = '0';
        el.style.height = '0';

        let naturalHeight = el.scrollHeight;
        let paddingTopPx = parseFloat(targetPaddingTop) || 0;
        let paddingBottomPx = parseFloat(targetPaddingBottom) || 0;
        let borderTopPx = parseFloat(computedStyle.borderTopWidth) || 0;
        let borderBottomPx = parseFloat(computedStyle.borderBottomWidth) || 0;

        let targetHeight = ('border-box' === boxSizing)
            ? naturalHeight + paddingTopPx + paddingBottomPx + borderTopPx + borderBottomPx
            : naturalHeight;

        el.style.transition = `height ${duration}ms ease, padding ${duration}ms ease`;

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                el.style.height = targetHeight + 'px';
                el.style.paddingTop = targetPaddingTop;
                el.style.paddingBottom = targetPaddingBottom;
            });
        });

    } else {
        el.style.overflow = 'hidden';
        el.style.height = el.scrollHeight + 'px';
        el.style.transition = `height ${duration}ms ease, padding ${duration}ms ease`;

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                el.style.height = '0';
                el.style.paddingTop = '0';
                el.style.paddingBottom = '0';
            });
        });
    }
}


/**
 * 停止 slide 動畫，並凍結在當前位置
 *
 * @access    public
 *
 * @param     {HTMLElement}   el   目標元素
 *
 * @return    {void}
 */
export function slideStop(el) {
    if (!isElement(el)) {
        devError('[slideStop] Invalid element: must be an HTMLElement.');
        return;
    }

    if ('function' === typeof el._slideStop) {
        el._slideStop();
    }
}




/**========================================================================
 *
 * @description 環境偵測
 *
 * ========================================================================*/

/**
 * 判斷是否為 IOS 裝置
 *
 * @access    public
 *
 * @return    {boolean}
 */
export function isIOS() {
    if ('undefined' === typeof navigator) return false;

    let userAgent = navigator.userAgent || navigator.vendor || window.opera;
    return /iPhone|iPad|iPod/.test(userAgent) && !window.MSStream;
}


/**
 * 判斷是否為行動裝置
 *
 * @access    public
 *
 * @return    {boolean}
 */
export function isMobileDevice() {
    if ('undefined' === typeof document || 'undefined' === typeof navigator) return false;

    /* 是否支援觸控功能 (呼叫時才判斷，避免 SSR 在 import 階段出錯) */
    let touchSupport = 'ontouchend' in document;
    if (!touchSupport) return false;

    let userAgent = navigator.userAgent;

    /* 基礎行動裝置偵測 */
    let mobileRegex = [/Android/i, /iPhone/i, /iPad/i, /iPod/i, /BlackBerry/i, /Windows Phone/i];
    let isMobileUA = mobileRegex.some(device => device.test(userAgent));

    /* 確認是否多點觸碰 */
    let isIPad = (1 < navigator.maxTouchPoints && /Macintosh/i.test(userAgent));

    /* 確認螢幕尺寸 */
    let isSmallScreen = 1024 > Math.min(screen.width, screen.height);

    return (isMobileUA || (isIPad && isSmallScreen));
}




/**========================================================================
 *
 * @description 網址參數
 *
 * ========================================================================*/

/**
 * 獲取網址 Search 參數值
 *
 * @access    public
 *
 * @param     {string}  search    參數鍵名
 *
 * @return    {string|null}
 */
export function getSearch(search = '') {
    if ('undefined' === typeof location) return null;

    return new URLSearchParams(location.search).get(search);
}


/**
 * 獲取網址 Hash 參數值
 *
 * @access    public
 *
 * @param     {string}  key       目標鍵名 (選填)
 *
 * @return    {string|object|null}
 */
export function getHash(key = '') {
    if ('undefined' === typeof location) return null;

    let hash = location.hash;
    if (!hash || 1 >= hash.length) return null;

    /* 清理hash，只保留['字母', '數字', '=', '-', '&'] */
    let cleanedHash = hash.substring(1).replace(/[^a-zA-Z0-9=&-]/g, '');
    if (!cleanedHash) return null;

    let hashParts = cleanedHash.split('#');
    let result = {};

    hashParts.forEach(part => {
        let params = new URLSearchParams(part);
        for (let [key, value] of params) {
            result[key] = encodeURIComponent(value);
        }
    });

    if (!key) {
        return 0 < Object.keys(result).length ? result : null;
    }

    return result[key] ? decodeURIComponent(result[key]) : null;
}


/**
 * 寫入網址 Hash 參數值
 *
 * 注意：若專案使用 hash 模式的路由 (如 Vue Router 的 createWebHashHistory)，
 * 請勿使用此函式，會與路由衝突。
 *
 * @access    public
 *
 * @param     {string}  key       目標鍵名
 * @param     {string}  value     欲寫入之值
 *
 * @return    {boolean}
 */
export function setHash(key, value) {
    if ('undefined' === typeof location) return false;

    /* 獲取當前的 hash 物件 */
    let currentHash = getHash() || {};

    /* 清理hash，只保留['字母', '數字', '=', '-', '&'] */
    let cleanedKey = key.replace(/[^a-zA-Z0-9=&-]/g, '');
    if (!cleanedKey) return false;

    /* 如果 value 是 null 或 undefined，則移除該 key */
    if (null === value || undefined === value) {
        delete currentHash[cleanedKey];
    } else {
        /* 清理value，移除危險字元並編碼 */
        let cleanedValue = String(value).replace(/[^a-zA-Z0-9=&-]/g, '');
        currentHash[cleanedKey] = encodeURIComponent(cleanedValue);
    }

    /* 將物件轉換成 hash 字串 */
    let params = new URLSearchParams();
    for (let [k, v] of Object.entries(currentHash)) {
        params.append(k, decodeURIComponent(v));
    }
    let hashString = params.toString();

    /* 更新 URL hash */
    if (hashString) {
        location.hash = hashString;
    } else {
        /* 如果 hash 為空，移除 hash */
        history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    return true;
}




/**========================================================================
 *
 * @description 監聽與效能優化
 *
 * ========================================================================*/

/**
 * resize事件
 *
 * 此為本檔唯一的 const 物件 (保留主線的 IIFE 模組寫法)。
 * 以 Object.freeze 凍結；因成員只有函式、沒有巢狀物件，第一層凍結即足夠。
 *
 * @access    public
 *
 * @return    {void}
 */
export const ResizeHandler = (() => {
    /* 預設時間間隔 */
    let delayDefault = 400;

    /**
     * 初始化方法
     *
     * @access    public
     *
     * @param     {function}            customResizeEvent               自訂處理函式
     * @param     {Object}              options                         選項
     * @param     {string|HTMLElement}  options.targetSelector          監控目標 (選擇器或元素)
     * @param     {number}              options.debounceDelay           防抖延遲時間
     * @param     {string}              options.direction               監控方向 ('x' | 'y' | 'both')
     *
     * @return    {Object}    包含 destroy 方法的物件
     */
    function init(customResizeEvent, { targetSelector = 'html', debounceDelay = delayDefault, direction = 'x' } = {}) {
        /* SSR 或找不到目標時回傳空的 destroy，避免元件卸載時呼叫失敗 */
        if ('undefined' === typeof document) {
            return { destroy() {} };
        }

        let targetEl = ('string' === typeof targetSelector) ? document.querySelector(targetSelector) : targetSelector;
        if (!targetEl) {
            return { destroy() {} };
        }

        /* 判斷是否為視窗等級的監控 (html 或 body) */
        let isViewportTarget = (document.documentElement === targetEl || document.body === targetEl);
        let watchX = 'x' === direction || 'both' === direction;
        let watchY = 'y' === direction || 'both' === direction;

        /* 明確初始化：viewport 等級用 innerWidth/innerHeight，一般元素用 offsetWidth/offsetHeight */
        let lastWidth  = isViewportTarget ? window.innerWidth  : targetEl.offsetWidth;
        let lastHeight = isViewportTarget ? window.innerHeight : targetEl.offsetHeight;

        let resizeObserver      = null;
        let windowResizeHandler = null;

        /* 包裝回調函式 */
        let debouncedCustomEvent = debounce(() => {
            if ('function' === typeof customResizeEvent) {
                customResizeEvent();
            }
        }, debounceDelay);

        /**
         * 比對尺寸是否改變，有變化則觸發回調
         *
         * @access    private
         *
         * @param     {number}  currentWidth    目前寬度
         * @param     {number}  currentHeight   目前高度
         *
         * @return    {void}
         */
        function checkResize(currentWidth, currentHeight) {
            let trigger = false;

            if (watchX && currentWidth !== lastWidth) {
                lastWidth = currentWidth;
                trigger = true;
            }

            if (watchY && currentHeight !== lastHeight) {
                lastHeight = currentHeight;
                trigger = true;
            }

            if (trigger) {
                debouncedCustomEvent();
            }
        }

        /* 情況 A：viewport 等級且需要監控 Y 軸 → 使用 window resize
         * body / html 高度由內容決定，ResizeObserver 對視窗高度變化無感
         * direction: 'both' 時，X 軸也一併由 window resize 處理 */
        if (isViewportTarget && watchY) {
            windowResizeHandler = () => {
                /* direction: 'y' 時傳入 lastWidth，確保 X 軸比對永遠不觸發 */
                let currentW = watchX ? window.innerWidth : lastWidth;
                checkResize(currentW, window.innerHeight);
            };

            window.addEventListener('resize', windowResizeHandler);
        }

        /* 情況 B：一般元素，或 viewport 元素「只監控 X 軸」→ 使用 ResizeObserver */
        if (!isViewportTarget || (watchX && 'both' !== direction)) {
            resizeObserver = new ResizeObserver((entries) => {
                let entry = entries[0];
                if (!entry) return;

                let { width, height } = entry.contentRect;
                checkResize(width, height);
            });

            resizeObserver.observe(targetEl);
        }

        /* 初始觸發一次 */
        if ('function' === typeof customResizeEvent) {
            customResizeEvent();
        }

        return {
            /**
             * 移除所有監聽器
             *
             * @access    public
             *
             * @return    {void}
             */
            destroy() {
                if (resizeObserver) {
                    resizeObserver.disconnect();
                    resizeObserver = null;
                }

                if (windowResizeHandler) {
                    window.removeEventListener('resize', windowResizeHandler);
                    windowResizeHandler = null;
                }
            }
        };
    }

    return Object.freeze({ init });
})();


/**
 * 滾動效能優化
 *
 * 注意：以 callback.length 判斷模式 (0 個參數為節能模式，有參數為詳細模式)。
 * 傳入經過 bind、debounce 包裝或帶預設參數的函式時，length 會改變，模式會誤判。
 *
 * @access   public
 *
 * @param    {Function} callback - () => {} (節能模式) 或 (data) => {} (詳細模式)
 *
 * @return   {Function} destroy - 解除監聽函式
 */
export function observeScroll(callback) {
    if ('function' !== typeof callback) return;

    /* SSR：回傳空的解除函式，避免元件卸載時呼叫失敗 */
    if ('undefined' === typeof window) return function destroy() {};

    /* 滾動緩衝 */
    let buffer = 2;

    let ticking = false;

    /* 紀錄上一次捲動的位置 */
    let wasTop = false;
    let wasBottom = false;
    let lastScrollTop = (0 < callback.length) ? (window.scrollY || document.documentElement.scrollTop) : null;

    /**
     * 滾動事件處理
     *
     * @access    private
     *
     * @param     {Event}  e   事件物件
     *
     * @return    {void}
     */
    function handler(e) {
        if (ticking) return;

        ticking = true;
        window.requestAnimationFrame(() => {
            if (0 === callback.length) {
                callback();
            } else {
                let currentScrollTop = Math.max(0, window.scrollY || document.documentElement.scrollTop);
                let windowHeight = window.innerHeight;
                let docHeight = document.documentElement.scrollHeight;

                let direction = 'none';
                let delta = currentScrollTop - lastScrollTop;

                if (Math.abs(delta) > buffer) {
                    direction = 0 < delta ? 'down' : 'up';
                }

                let isTop = 0 >= currentScrollTop;
                let isBottom = currentScrollTop + windowHeight >= docHeight - 1;

                let shouldCall = 'none' !== direction || (isTop && !wasTop) || (isBottom && !wasBottom);

                if (shouldCall) {
                    /* 回傳項目 */
                    callback({
                        event: e,
                        direction,
                        scrollTop: currentScrollTop,
                        prevScrollTop: lastScrollTop,
                        isTop: isTop,
                        isBottom: isBottom
                    });
                }

                lastScrollTop = currentScrollTop;
                wasTop = isTop;
                wasBottom = isBottom;
            }

            ticking = false;
        });
    }

    let options = {
        passive: true
    };
    let events = ['wheel', 'touchmove', 'scroll'];

    /* 綁定事件 */
    events.forEach(evt => window.addEventListener(evt, handler, options));

    /**
     * 解除監聽機制
     *
     * @access    public
     *
     * @return    {void}
     */
    return function destroy() {
        events.forEach(evt => window.removeEventListener(evt, handler, options));
        lastScrollTop = null;
        ticking = wasTop = wasBottom = false;
    };
}


/**
 * 視差滾動進度計算
 *
 * @access  public
 *
 * @param   {Object}       config
 * @param   {HTMLElement}  config.childEl    偵測目標元素
 * @param   {string}       config.startMode  起始模式（預設 'bottom'
 *
 * @return  {number}                         progress 0~1
 */
export function getParallaxPercent(config) {
    let {
        childEl,
        startMode = 'bottom'
    } = config;

    if (!isElement(childEl)) {
        return devError('[getParallaxPercent] config.childEl must be a valid HTMLElement.');
    }

    let parentEl = childEl.parentElement;

    if (!isElement(parentEl)) {
        return devError('[getParallaxPercent] childEl must have a valid parent HTMLElement.');
    }

    let stickyTop = parseFloat(getComputedStyle(childEl).top) || 0;
    let parentRect = parentEl.getBoundingClientRect();
    let vh = window.innerHeight;
    let parentH = parentEl.offsetHeight;
    let childH = childEl.offsetHeight;

    /* progress = 0 時，parentRect.top 的值 */
    let startY = 'top' === startMode ? -stickyTop : vh - stickyTop;

    /* progress = 1 時，parentRect.top 的值 */
    let endY = stickyTop + childH - parentH;
    let rate = clamp(0, (parentRect.top - startY) / (endY - startY), 1);

    return rate;
}




/**========================================================================
 *
 * @description 介面行為控制
 *
 * ========================================================================*/

/**
 * 平滑捲動至指定座標 (使用 requestAnimationFrame)
 *
 * @access    public
 *
 * @param     {number}  targetPos  目標 Y 軸座標
 * @param     {number}  duration   動畫持續時間 (ms)
 *
 * @return    {void}
 */
export function smoothScrollTo(targetPos, duration = 1000) {
    if ('undefined' === typeof window) return;

    if (smoothScrollTo._rafId) {
        cancelAnimationFrame(smoothScrollTo._rafId);
        smoothScrollTo._rafId = null;
    }

    let startPos = window.scrollY;
    let distance = targetPos - startPos;
    let startTime = null;

    /**
     * 二次方緩動公式 (Ease-in-out)
     *
     * @param {number} t - 當前時間
     * @param {number} b - 起始位置
     * @param {number} c - 總位移量
     * @param {number} d - 總持續時間
     * @return {number}
     */
    function easeInOutQuad(t, b, c, d) {
        t /= d / 2;
        if (1 > t) {
            return (c / 2) * t * t + b;
        }
        t--;
        return (-c / 2) * (t * (t - 2) - 1) + b;
    }


    /**
     * 執行補間動畫幀
     *
     * @param {number} currentTime - 當前時間戳
     * @return {void}
     */
    function animation(currentTime) {
        if (null === startTime) {
            startTime = currentTime;
        }

        let timeElapsed = currentTime - startTime;
        let run = easeInOutQuad(timeElapsed, startPos, distance, duration);

        window.scrollTo(0, run);

        if (timeElapsed < duration) {
            smoothScrollTo._rafId = requestAnimationFrame(animation);
        } else {
            window.scrollTo(0, targetPos);
            smoothScrollTo._rafId = null;
        }
    }

    smoothScrollTo._rafId = requestAnimationFrame(animation);
}


/**
 * 返回頂部
 *
 * @access    public
 *
 * @param     {number}  speed       滾動時長(ms)
 *
 * @return    {void}
 */
export function scrollToTop(speed = 1000) {
    smoothScrollTo(0, speed);
}


/**
 * scroll down
 *
 * @access    public
 *
 * @param     {boolean} isHeader    扣除頁首高度
 * @param     {number}  speed       捲動速度 (ms)
 *
 * @return    {void}
 */
export function scrollDown(isHeader = false, speed = 800) {
    if ('undefined' === typeof window) return;

    let offset = 0;

    if (isHeader) {
        let header = document.querySelector('header');
        offset = header ? header.offsetHeight : (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--headerHeight'), 10) || 0);
    }

    let windowHeight = window.innerHeight;
    let targetPos = window.scrollY + windowHeight - offset;

    smoothScrollTo(targetPos, speed);
}




/**========================================================================
 *
 * @description API呼叫
 *
 * ========================================================================*/

/**
 * 建立 Promise 封裝的非同步機制
 *
 * 注意：回應格式須為 { data: ... }，這是公司後端的約定。
 *
 * @access    public
 *
 * @param     {string}   url    請求網址
 * @param     {Object}   data   資料物件
 *
 * @return    {Promise}
 */
export function makeFetchPromise(url, data) {
    let isFormData = 'undefined' !== typeof FormData && data instanceof FormData;
    return new Promise((resolve, reject) => {
        fetch(url, {
            method: 'POST',
            cache: 'no-cache',
            headers: isFormData ? {} : { 'Content-Type': 'application/json' },
            body: isFormData ? data : JSON.stringify(data)
        }).then((response) => {
            if (!response.ok) {
                throw new Error('連線失敗');
            }
            return response.json();
        })
            .then((respon) => {
                if (respon && respon.data) {
                    resolve(respon.data);
                } else {
                    reject(new Error('AJAX 錯誤：沒有取得有效資料'));
                }
            })
            .catch((error) => {
                /* 防止 Promise 懸掛 */
                reject(error);
            });
    });
}
