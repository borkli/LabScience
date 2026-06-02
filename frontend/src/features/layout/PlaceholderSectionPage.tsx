import { Card, Typography } from 'antd'

type PlaceholderSectionPageProps = {
  title: string
}

export function PlaceholderSectionPage({ title }: PlaceholderSectionPageProps) {
  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div className="page-toolbar__main">
          <Typography.Title level={1} className="page-title">
            {title}
          </Typography.Title>
        </div>
      </div>
      <Card className="panel panel-section">
        <Typography.Text className="panel-subtitle">
          Раздел доступен в меню и будет подключен к рабочему сценарию после настройки демонстрационного контура.
        </Typography.Text>
      </Card>
    </div>
  )
}
