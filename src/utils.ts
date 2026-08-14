import { defineStore } from 'pinia'
import type { PiniaPlugin, Store, StoreDefinition } from 'pinia'

/** 是否可走跨页签广播（SSR / 无 BroadcastChannel 时跳过） */
const canUseBroadcast = () =>
  typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'

/** 写在 defineStore options 上，标明是否 localStorage（才跨页签同步） */
const SACO_LOCAL = 'sacoLocal'

/** 跨页签：BroadcastChannel 同步（本页签发出，其它页签接收；不投递给自己） */
export const asyncPinia: PiniaPlugin = ({ store, options }) => {
  if (!canUseBroadcast()) return
  // 仅 local === true（localStorage）才跨页签；sessionStorage 只属于当前页签
  if (!(options as { sacoLocal?: boolean }).sacoLocal) return

  const channel = new BroadcastChannel(`saco-pinia:${store.$id}`)
  let asyncTimer: ReturnType<typeof setTimeout> | undefined
  /** 正在套用其它页签的补丁，避免 $subscribe 再广播回去形成回环 */
  let applying = false

  channel.addEventListener('message', ({ data }) => {
    // 防抖形式
    clearTimeout(asyncTimer)
    asyncTimer = setTimeout(() => {
      applying = true
      try {
        // 序列化替换
        store.$patch(data ?? {})
        // 若存在回调则触发
        store?.asyncStore?.()
      } finally {
        applying = false
      }
    }, 100)
  })

  store.$subscribe((_mutation, state) => {
    if (applying) return
    channel.postMessage(JSON.parse(JSON.stringify(state)))
  }, { detached: true, flush: 'sync' })

  const dispose = store.$dispose.bind(store)
  store.$dispose = () => {
    clearTimeout(asyncTimer)
    channel.close()
    dispose()
  }
}

/**
 * 创建数据仓库
 * @param id 标识
 * @param options 配置项
 * @param paths state缓存列表；不传则不持久化
 * @param local 是否使用localStorage缓存，默认：true
 * @returns piniaStore
 */
export function createStore<
  const Id extends string,
  S extends Record<string, any>,
  G extends Record<string, any> = {},
  A extends Record<string, any> = {}
>(
  id: Id,
  options: {
    state?: () => S
    getters?: G & ThisType<Store<Id, S, G, A>>
    actions?: A & ThisType<Store<Id, S, G, A>>
  },
  paths?: Array<keyof S & string>,
  local: boolean = true
) {
  return defineStore(id, {
    ...options,
    ...(paths?.length
      ? {
          persist: {
            key: id,
            storage: local ? localStorage : sessionStorage,
            paths,
          },
        }
      : {}),
    // 给 asyncPinia 判断：localStorage 才广播
    [SACO_LOCAL]: local,
  } as any) as StoreDefinition<Id, S, G, A>
}