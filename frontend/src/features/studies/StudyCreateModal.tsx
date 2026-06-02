import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Form, Input, Modal, Select } from 'antd'
import type { AuthUser } from '../../api/auth'
import { createStudy, getDepartments, type CreateStudyPayload } from '../../api/studies'

type StudyCreateModalProps = {
  open: boolean
  user: AuthUser
  onClose: () => void
  onCreated: (studyId: string) => void
}

export function StudyCreateModal({ open, user, onClose, onCreated }: StudyCreateModalProps) {
  const [form] = Form.useForm<CreateStudyPayload>()
  const queryClient = useQueryClient()
  const isAdmin = user.role === 'admin'

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: getDepartments,
    enabled: open,
  })

  const createMutation = useMutation({
    mutationFn: createStudy,
    onSuccess: async (study) => {
      await queryClient.invalidateQueries({ queryKey: ['studies'] })
      form.resetFields()
      onCreated(study.id)
    },
  })

  function handleCancel() {
    form.resetFields()
    onClose()
  }

  async function handleSubmit() {
    const values = await form.validateFields()
    createMutation.mutate({
      title: values.title.trim(),
      description: values.description?.trim(),
      department_id: isAdmin ? values.department_id : undefined,
    })
  }

  return (
    <Modal
      title="Создать исследование"
      open={open}
      okText="Создать"
      cancelText="Отмена"
      onCancel={handleCancel}
      onOk={handleSubmit}
      confirmLoading={createMutation.isPending}
      destroyOnHidden
    >
      {createMutation.isError ? (
        <Alert
          className="form-alert"
          type="error"
          showIcon
          title="Исследование не создано"
          description="Проверьте поля и права доступа."
        />
      ) : null}

      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="title"
          label="Название"
          rules={[{ required: true, whitespace: true, message: 'Укажите название исследования.' }]}
        >
          <Input maxLength={255} autoFocus />
        </Form.Item>
        <Form.Item name="description" label="Описание">
          <Input.TextArea rows={4} maxLength={2000} />
        </Form.Item>

        {isAdmin ? (
          <Form.Item
            name="department_id"
            label="Подразделение"
            rules={[{ required: true, message: 'Выберите подразделение.' }]}
          >
            <Select
              loading={departmentsQuery.isLoading}
              options={(departmentsQuery.data ?? []).map((department) => ({
                label: department.name,
                value: department.id,
              }))}
            />
          </Form.Item>
        ) : (
          <Form.Item label="Подразделение">
            <Input value={user.department_name ?? 'Не указано'} disabled />
          </Form.Item>
        )}
      </Form>
    </Modal>
  )
}
