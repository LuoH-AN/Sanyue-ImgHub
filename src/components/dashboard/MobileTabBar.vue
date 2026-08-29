<template>
    <Teleport to="body">
        <nav v-if="visible" class="mobile-tabbar" aria-label="main navigation">
            <button
                v-for="tab in tabs"
                :key="tab.name"
                class="mobile-tabbar-item"
                :class="{ 'is-active': tab.name === activeTab }"
                type="button"
                :aria-current="tab.name === activeTab ? 'page' : undefined"
                @click="handleTabClick(tab)"
            >
                <font-awesome-icon :icon="tab.icon" class="mobile-tabbar-icon"></font-awesome-icon>
                <span class="mobile-tabbar-label">{{ $t(tab.label) }}</span>
            </button>
        </nav>
    </Teleport>
</template>

<script>
export default {
    name: 'MobileTabBar',
    props: {
        activeTab: {
            type: String,
            default: 'dashboard'
        }
    },
    data() {
        return {
            mql: null,
            visible: false
        }
    },
    computed: {
        // 与 DashboardTabs 保持一致的四入口
        tabs() {
            return [
                { name: 'dashboard', icon: 'images', label: 'dashboardTabs.fileManagement' },
                { name: 'customerConfig', icon: 'user-cog', label: 'dashboardTabs.userManagement' },
                { name: 'systemConfig', icon: 'cogs', label: 'dashboardTabs.systemSettings' },
                { name: 'upload', icon: 'upload', label: 'dashboardTabs.fileUpload' }
            ];
        }
    },
    mounted() {
        this.mql = window.matchMedia('(max-width: 768px)')
        this.visible = this.mql.matches
        this.mql.addEventListener('change', this.handleMqlChange)
    },
    beforeUnmount() {
        this.mql?.removeEventListener('change', this.handleMqlChange)
    },
    methods: {
        handleMqlChange(e) {
            this.visible = e.matches
        },
        handleTabClick(tab) {
            if (tab.name === this.activeTab) {
                // 点击当前页：刷新列表（与 DashboardTabs 行为一致交给父级处理）
                this.$emit('refresh')
                return
            }
            // upload 页在路由表中是根路径 '/'
            this.$router.push(tab.name === 'upload' ? '/' : `/${tab.name}`)
        }
    }
}
</script>

<style scoped>
.mobile-tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1300;
    display: none;
    align-items: stretch;
    justify-content: space-around;
    padding: 4px 8px calc(4px + env(safe-area-inset-bottom));
    background: var(--glass-bg);
    backdrop-filter: blur(20px) saturate(1.4);
    -webkit-backdrop-filter: blur(20px) saturate(1.4);
    border-top: 1px solid var(--glass-border);
}
@media (max-width: 768px) {
    .mobile-tabbar {
        display: flex;
    }
}
.mobile-tabbar-item {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 52px;
    padding: 6px 4px;
    border: none;
    border-radius: 12px;
    background: transparent;
    color: var(--el-text-color-secondary);
    cursor: pointer;
    transition: color 0.16s ease, background-color 0.2s ease;
    -webkit-tap-highlight-color: transparent;
}
.mobile-tabbar-item:active {
    background: var(--el-fill-color-light);
}
.mobile-tabbar-item.is-active {
    color: var(--primary-color-accent);
}
.mobile-tabbar-icon {
    font-size: 19px;
}
.mobile-tabbar-label {
    font-size: 11px;
    line-height: 1;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
</style>
