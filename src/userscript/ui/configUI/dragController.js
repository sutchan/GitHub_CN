/**
 * 浮动入口按钮拖动模块
 * @file src/userscript/ui/configUI/dragController.js
 * @description 让右下角入口按钮可自由拖动：指针事件拖拽、视口边界约束、
 *   位置写入 localStorage 并在刷新后恢复；拖动结束时在 pointerup 后短窗口内抑制一次指针合成 click。
 */

/** 位置持久化键（左/上相对视口的像素坐标） */
export const POSITION_STORAGE_KEY = 'github-i18n-floating-button-position';

/** 位移小于该值仍按点击处理，避免手抖把点击判成拖动 */
const DRAG_THRESHOLD_PX = 4;

/** 按钮与视口边缘的最小间距 */
const VIEWPORT_MARGIN_PX = 8;

/** 尺寸测量失败时的兜底值 */
const DEFAULT_BUTTON_SIZE_PX = 52;

/** 拖动释放后抑制合成 click 的时间窗口（毫秒），以 pointerup 时间戳为基准 */
const SUPPRESS_CLICK_WINDOW_MS = 250;

/** 读取已保存的位置，非法数据一律丢弃 */
function readStoredPosition() {
  try {
    const raw = localStorage.getItem(POSITION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.left !== 'number' || typeof parsed?.top !== 'number') return null;
    return parsed;
  } catch (_error) {
    return null;
  }
}

/** 写入位置，存储不可用时静默跳过 */
function storePosition(left, top) {
  try {
    localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify({ left, top }));
  } catch (_error) {
    // 隐私模式或配额不足：位置仅在本次会话生效
  }
}

/**
 * 把坐标夹到视口内，保证按钮左右上下都不会被拖出屏幕
 * @param {number} left - 期望的左边距
 * @param {number} top - 期望的上边距
 * @param {{width:number,height:number}} size - 按钮尺寸
 * @returns {{left:number,top:number}} 合法的坐标
 */
export function clampToViewport(left, top, size) {
  const maxLeft = Math.max(VIEWPORT_MARGIN_PX, window.innerWidth - size.width - VIEWPORT_MARGIN_PX);
  const maxTop = Math.max(
    VIEWPORT_MARGIN_PX,
    window.innerHeight - size.height - VIEWPORT_MARGIN_PX,
  );
  return {
    left: Math.min(Math.max(left, VIEWPORT_MARGIN_PX), maxLeft),
    top: Math.min(Math.max(top, VIEWPORT_MARGIN_PX), maxTop),
  };
}

/** 用 left/top 定位；此时必须清掉 right/bottom，否则两者会同时生效 */
function placeButton(button, left, top) {
  button.style.left = `${Math.round(left)}px`;
  button.style.top = `${Math.round(top)}px`;
  button.style.right = 'auto';
  button.style.bottom = 'auto';
}

/** 拖动结束后恢复上一次保存的位置（无记录或记录已越界时回落到默认右下角） */
export function restoreDragPosition(element) {
  const saved = readStoredPosition();
  if (!saved) return;
  const rect = element.getBoundingClientRect();
  const pos = clampToViewport(saved.left, saved.top, {
    width: rect.width || DEFAULT_BUTTON_SIZE_PX,
    height: rect.height || DEFAULT_BUTTON_SIZE_PX,
  });
  placeButton(element, pos.left, pos.top);
}

/**
 * 绑定拖动行为
 * @param {HTMLElement} element - 被移动并记录位置的元素
 * @param {HTMLElement} [handle=element] - 接收指针事件的拖动手柄（默认同 element）
 */
export function makeDraggable(element, handle = element) {
  let pressed = false;
  let dragging = false;
  /** 抑制合成 click 的截止时间戳（0 表示不抑制） */
  let suppressClickUntil = 0;
  /** 最近一次 pointerdown 的时间戳，用于区分键盘激活与指针合成 click */
  let lastPointerDownAt = 0;
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let offsetX = 0;
  let offsetY = 0;

  function clearSuppressClick() {
    suppressClickUntil = 0;
  }

  function finishPress(event) {
    if (event && activePointerId !== null && event.pointerId !== activePointerId) return;
    window.removeEventListener('pointermove', handleMove);
    window.removeEventListener('pointerup', finishPress);
    window.removeEventListener('pointercancel', finishPress);
    if (dragging) {
      // 取样式值而非再量布局：拖动中样式已是最终位置，且无布局环境 rect 会返回 0
      const left = parseFloat(element.style.left);
      const top = parseFloat(element.style.top);
      if (Number.isFinite(left) && Number.isFinite(top)) {
        storePosition(left, top);
      }
      // 以 pointerup 时刻开启抑制窗口，覆盖延迟到达的合成 click（触屏/辅助技术可达 80ms+）
      suppressClickUntil = Date.now() + SUPPRESS_CLICK_WINDOW_MS;
    }
    pressed = false;
    dragging = false;
    activePointerId = null;
    element.classList.remove('github-i18n-dragging');
  }

  function handleMove(event) {
    if (!pressed || (activePointerId !== null && event.pointerId !== activePointerId)) return;
    if (!dragging) {
      const moved = Math.abs(event.clientX - startX) + Math.abs(event.clientY - startY);
      if (moved < DRAG_THRESHOLD_PX) return;
      dragging = true;
      element.classList.add('github-i18n-dragging');
    }
    const rect = element.getBoundingClientRect();
    const pos = clampToViewport(event.clientX - offsetX, event.clientY - offsetY, {
      width: rect.width,
      height: rect.height,
    });
    placeButton(element, pos.left, pos.top);
    // 触边后元素会落后于指针，重算抓取偏移，往回拖时才不会「黏住不动」
    offsetX = event.clientX - pos.left;
    offsetY = event.clientY - pos.top;
  }

  handle.addEventListener(
    'click',
    (event) => {
      if (suppressClickUntil === 0) return;
      // 窗口过期即放行，避免残留吞掉后续真实点击
      if (Date.now() > suppressClickUntil) {
        clearSuppressClick();
        return;
      }
      // 键盘 Enter/Space：detail=0 且屏幕坐标为 (0,0)，且本次激活前无最近 pointerdown
      const isKeyboardActivation =
        event.detail === 0 &&
        event.screenX === 0 &&
        event.screenY === 0 &&
        (lastPointerDownAt === 0 || Date.now() - lastPointerDownAt > SUPPRESS_CLICK_WINDOW_MS);
      if (isKeyboardActivation) return;
      // 首次指针 click 消费抑制即止，后续点击不再被吞
      clearSuppressClick();
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );

  handle.addEventListener('pointerdown', (event) => {
    if (pressed || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const rect = element.getBoundingClientRect();
    startX = event.clientX;
    startY = event.clientY;
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    activePointerId = event.pointerId ?? null;
    lastPointerDownAt = Date.now();
    pressed = true;
    dragging = false;
    clearSuppressClick();
    // 不调用 setPointerCapture：捕获会把 pointerup/click 重定向到容器，内部按钮收不到点击；
    // 改为拖动期间在 window 上监听，按钮点击与拖动手柄共存
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', finishPress);
    window.addEventListener('pointercancel', finishPress);
  });

  // 视口变化后可能把工具条留在屏幕外，重新夹一次
  window.addEventListener('resize', () => {
    const rect = element.getBoundingClientRect();
    if (!element.style.left) return;
    const pos = clampToViewport(rect.left, rect.top, { width: rect.width, height: rect.height });
    placeButton(element, pos.left, pos.top);
  });
}
