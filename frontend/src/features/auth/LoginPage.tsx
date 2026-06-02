import { LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons'
import { Alert, Button, Checkbox, Form, Input, Modal, Typography, message } from 'antd'
import { useState } from 'react'
import { getCurrentUser, login, requestPasswordReset, type AuthUser } from '../../api/auth'

type LoginFormValues = {
  login: string
  password: string
  remember_me?: boolean
}

type PasswordResetValues = {
  email: string
}

type LoginPageProps = {
  onAuthenticated: (user: AuthUser) => void
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [isResetOpen, setIsResetOpen] = useState(false)
  const [isResetSubmitting, setIsResetSubmitting] = useState(false)
  const [loginForm] = Form.useForm<LoginFormValues>()
  const [resetForm] = Form.useForm<PasswordResetValues>()

  async function handleLogin(values: LoginFormValues) {
    setIsSubmitting(true)
    setAuthError(null)

    try {
      await login({
        login: values.login,
        password: values.password,
        remember_me: values.remember_me,
      })
      const user = await getCurrentUser()
      onAuthenticated(user)
    } catch {
      setAuthError('Не удалось войти. Проверьте логин, e-mail и пароль.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handlePasswordReset(values: PasswordResetValues) {
    setIsResetSubmitting(true)

    try {
      await requestPasswordReset(values.email)
      message.success('Запрос на восстановление принят')
      resetForm.resetFields()
      setIsResetOpen(false)
    } catch {
      message.error('Не удалось отправить запрос')
    } finally {
      setIsResetSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel" aria-labelledby="login-title">
        <div className="auth-panel__header">
          <div className="auth-product">LabScience</div>
          <Typography.Title level={2} id="login-title" className="auth-panel__title">
            Вход
          </Typography.Title>
        </div>

        {authError && (
          <Alert
            showIcon
            type="error"
            title={authError}
            className="auth-alert"
          />
        )}

        <Form
          form={loginForm}
          layout="vertical"
          requiredMark={false}
          initialValues={{ remember_me: true }}
          onFinish={handleLogin}
        >
          <Form.Item
            name="login"
            label="Логин или e-mail"
            rules={[
              { required: true, message: 'Введите логин или e-mail' },
            ]}
          >
            <Input
              autoComplete="username"
              prefix={<UserOutlined />}
              placeholder="testtest или researcher@example.com"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="Пароль"
            rules={[{ required: true, message: 'Введите пароль' }]}
          >
            <Input.Password
              autoComplete="current-password"
              prefix={<LockOutlined />}
              placeholder="Пароль"
              size="large"
            />
          </Form.Item>

          <div className="auth-actions-row">
            <Form.Item name="remember_me" valuePropName="checked" noStyle>
              <Checkbox>Запомнить меня</Checkbox>
            </Form.Item>
            <Button type="link" className="auth-link" onClick={() => setIsResetOpen(true)}>
              Восстановить пароль
            </Button>
          </div>

          <Button
            block
            type="primary"
            htmlType="submit"
            size="large"
            loading={isSubmitting}
            className="auth-submit"
          >
            Войти
          </Button>
        </Form>
      </section>

      <Modal
        title="Восстановление пароля"
        open={isResetOpen}
        onCancel={() => setIsResetOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={resetForm}
          layout="vertical"
          requiredMark={false}
          onFinish={handlePasswordReset}
        >
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Введите email' },
              { type: 'email', message: 'Введите корректный email' },
            ]}
          >
            <Input autoComplete="email" prefix={<MailOutlined />} size="large" />
          </Form.Item>
          <Button block type="primary" htmlType="submit" loading={isResetSubmitting}>
            Отправить запрос
          </Button>
        </Form>
      </Modal>
    </main>
  )
}
