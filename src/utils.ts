import { defineStore } from 'pinia'
import type {
    PiniaPlugin,
    StateTree,
    Store,
    StoreDefinition,
} from 'pinia'
import 'pinia-plugin-persistedstate'

/** 是否可走跨页签广播（SSR / 无 BroadcastChannel 时跳过） */
const canUseBroadcast = () =>
    typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'

/** 写在 defineStore options 上，标明是否 localStorage（才跨页签同步） */
const SACO_LOCAL = 'sacoLocal'

declare module 'pinia' {
    export interface DefineStoreOptionsBase<S, Store> {
        /** 是否 localStorage（才跨页签同步） */
        sacoLocal?: boolean
    }
}

/** 跨页签：BroadcastChannel 同步（本页签发出，其它页签接收；不投递给自己） */
export const asyncPinia: PiniaPlugin = ({ store, options }) => {
    if (!canUseBroadcast()) return
    // 仅 local === true（localStorage）才跨页签；sessionStorage 只属于当前页签
    if (!options.sacoLocal) return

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

type InferState<O> = O extends { state?: () => infer S extends StateTree } ? S : {}
type InferGetters<O> = O extends { getters: infer G } ? G : {}
type InferActions<O> = O extends { actions: infer A } ? A : {}

/** this = Pinia Store：state + 解包后的 getter + actions + $dispose / $patch 等 */
type StoreOf<Id extends string, O> = Store<
    Id,
    InferState<O>,
    InferGetters<O>,
    InferActions<O>
>

/**
 * 创建数据仓库
 * @param id 标识
 * @param options 配置项
 * @param paths state缓存列表；不传则不持久化
 * @param local 是否使用localStorage缓存，默认：true
 * @returns piniaStore
 */
export function createStore<
    Id extends string,
    const O extends {
        state?: () => object
        getters?: object
        actions?: object
    },
>(
    id: Id,
    options: O & {
        getters?: ThisType<StoreOf<Id, O>>
        actions?: ThisType<StoreOf<Id, O>>
    },
    paths?: string[],
    local: boolean = true,
): StoreDefinition<Id, InferState<O>, InferGetters<O>, InferActions<O>> {
    return defineStore(id, {
        ...options,
        persist: paths?.length
            ? {
                key: id,
                storage: local ? localStorage : sessionStorage,
                pick: paths,
            }
            : false,
        // 给 asyncPinia 判断：localStorage 才广播
        [SACO_LOCAL]: local,
    } as any) as StoreDefinition<Id, InferState<O>, InferGetters<O>, InferActions<O>>
}

