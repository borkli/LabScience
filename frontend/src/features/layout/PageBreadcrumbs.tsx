import { ArrowLeftOutlined } from '@ant-design/icons'
import { Breadcrumb, Button, Tooltip } from 'antd'
import { useNavigate } from 'react-router-dom'

type BreadcrumbItem = {
  label: string
  path?: string
}

type PageBreadcrumbsProps = {
  backFallbackPath: string
  items: BreadcrumbItem[]
}

export function PageBreadcrumbs({ backFallbackPath, items }: PageBreadcrumbsProps) {
  const navigate = useNavigate()

  function handleBack() {
    if (window.history.length > 1) {
      navigate(-1)
      return
    }

    navigate(backFallbackPath)
  }

  return (
    <div className="page-breadcrumbs">
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        aria-label="Назад"
        className="page-breadcrumbs__back"
        onClick={handleBack}
      />
      <Breadcrumb
        items={items.map((item) => ({
          title: (
            <Tooltip title={item.label}>
              {item.path ? (
                <button
                  type="button"
                  className="page-breadcrumbs__link"
                  onClick={() => navigate(item.path as string)}
                >
                  <span className="page-breadcrumbs__label">{item.label}</span>
                </button>
              ) : (
                <span className="page-breadcrumbs__current">
                  <span className="page-breadcrumbs__label">{item.label}</span>
                </span>
              )}
            </Tooltip>
          ),
        }))}
      />
    </div>
  )
}
