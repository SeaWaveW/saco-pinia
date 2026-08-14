import { defineStore } from 'pinia'
import type { PiniaPlugin, Store, StoreDefinition } from 'pinia'

/** 跨页签：数据同步适配器(后续可以换成广播形式) */
export const asyncPinia: PiniaPlugin = ({ store }) => {
  let asyncTimer: NodeJS.Timeout
  window.addEventListener('storage', ({ key, newValue }) => {
    if (key === store.$id) {
      // 防抖形式
      clearTimeout(asyncTimer)
      asyncTimer = setTimeout(() => {
        // 序列化替换
        store.$patch(JSON.parse(newValue || '{}'))
        // 若存在回调则触发
        store?.asyncStore?.()
      }, 100)
    }
  })
}

/**
 * 创建数据仓库
 * @param id 标识
 * @param options 配置项
 * @param paths state缓存列表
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
    persist: {
      key: id,
      storage: local ? localStorage : sessionStorage,
      paths,
    } as any
  }) as StoreDefinition<Id, S, G, A>
}