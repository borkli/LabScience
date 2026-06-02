import {
  BarChartOutlined,
  DatabaseOutlined,
  ExperimentOutlined,
  FileExcelOutlined,
  LogoutOutlined,
  MenuOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import { Button, Drawer, Grid, Space } from 'antd'
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import type { AuthUser } from '../../api/auth'

const { useBreakpoint } = Grid

type AppShellProps = {
  user: AuthUser
  onLogout: () => void
}

const roleLabels: Record<AuthUser['role'], string> = {
  researcher: 'Исследователь',
  manager: 'Руководитель',
  admin: 'Администратор',
}

export function AppShell({ user, onLogout }: AppShellProps) {
  const screens = useBreakpoint()
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email
  const initials = [user.first_name, user.last_name]
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || user.email.slice(0, 2).toUpperCase()
  const activeSection = location.pathname.split('/').filter(Boolean)[0] || 'studies'
  const isDesktopNav = Boolean(screens.lg)
  const departmentLabel = user.department_name ?? (user.role === 'admin' ? 'Все подразделения' : 'Не указано')

  const navigationItems = [
    { key: 'studies', icon: <ExperimentOutlined />, label: 'Исследования', path: '/studies', disabled: false },
    { key: 'templates', icon: <DatabaseOutlined />, label: 'Шаблоны', path: '/templates', disabled: false },
    { key: 'imports', icon: <FileExcelOutlined />, label: 'Импорт данных', path: '/imports', disabled: false },
    { key: 'analysis', icon: <BarChartOutlined />, label: 'Расчеты', path: '/analysis', disabled: false },
    { key: 'access', icon: <SafetyCertificateOutlined />, label: 'Доступ', path: '/access', disabled: false },
    { key: 'settings', icon: <SettingOutlined />, label: 'Настройки', path: '/settings', disabled: false },
  ]

  async function handleLogout() {
    await onLogout()
    navigate('/login', { replace: true })
  }

  function renderNavigation() {
    return (
      <div className="app-sidebar">
        <div className="app-sidebar__brand">
          <div className="app-logo-mark" aria-hidden="true">LS</div>
          <div className="app-logo">LabScience</div>
        </div>

        <nav className="app-nav" aria-label="Основная навигация">
          {navigationItems.map((item) =>
            item.disabled ? (
              <span key={item.key} className="app-nav__item app-nav__item--disabled">
                <span className="app-nav__icon">{item.icon}</span>
                <span className="app-nav__label">{item.label}</span>
              </span>
            ) : (
              <NavLink
                key={item.key}
                to={item.path}
                className={({ isActive }) =>
                  isActive || activeSection === item.key
                    ? 'app-nav__item app-nav__item--active'
                    : 'app-nav__item'
                }
                onClick={() => setIsDrawerOpen(false)}
              >
                <span className="app-nav__icon">{item.icon}</span>
                <span className="app-nav__label">{item.label}</span>
              </NavLink>
            ),
          )}
        </nav>
      </div>
    )
  }

  return (
    <div className="app-shell">
      {isDesktopNav ? <aside className="app-sider">{renderNavigation()}</aside> : null}
      {!isDesktopNav ? (
        <Drawer
          placement="left"
          open={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          closable={false}
          width={264}
          rootClassName="app-drawer"
          styles={{ body: { padding: 0 } }}
        >
          {renderNavigation()}
        </Drawer>
      ) : null}
      <div className="app-main-layout">
        <header className="app-header">
          <div className="app-header__left">
            {!isDesktopNav ? (
              <Button
                type="text"
                icon={<MenuOutlined />}
                aria-label="Открыть навигацию"
                onClick={() => setIsDrawerOpen(true)}
              />
            ) : null}
            <div className="app-context">
              <div className="app-context__label">Подразделение</div>
              <div className="app-context__value">{departmentLabel}</div>
            </div>
          </div>
          <Space size={12} className="app-header__right">
            <div className="app-profile">
              <div className="app-profile__avatar">{initials}</div>
              <div className="app-profile__text">
                <div className="app-profile__name">{displayName}</div>
                <div className="app-profile__role">{roleLabels[user.role]}</div>
              </div>
            </div>
            <Button icon={<LogoutOutlined />} onClick={handleLogout}>
              Выйти
            </Button>
          </Space>
        </header>
        <main className="app-content">
          <div className="app-content__inner">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
