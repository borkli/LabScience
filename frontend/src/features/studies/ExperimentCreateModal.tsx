import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Form, Input, Modal } from 'antd'
import { createExperiment, type CreateExperimentPayload } from '../../api/studies'

type ExperimentCreateModalProps = {
  open: boolean
  studyId: string
  onClose: () => void
}

export function ExperimentCreateModal({ open, studyId, onClose }: ExperimentCreateModalProps) {
  const [form] = Form.useForm<CreateExperimentPayload>()
  const queryClient = useQueryClient()

  const createMutation = useMutation({
    mutationFn: (payload: CreateExperimentPayload) => createExperiment(studyId, payload),
    onSuccess: () => {
      form.resetFields()
      onClose()
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] })
      void queryClient.invalidateQueries({ queryKey: ['study-experiments', studyId] })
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
      started_at: values.started_at || null,
      finished_at: values.finished_at || null,
    })
  }

  return (
    <Modal
      title="Создать эксперимент"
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
          title="Эксперимент не создан"
          description="Проверьте название, даты и права доступа."
        />
      ) : null}

      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="title"
          label="Название"
          rules={[{ required: true, whitespace: true, message: 'Укажите название эксперимента.' }]}
        >
          <Input maxLength={255} autoFocus />
        </Form.Item>
        <Form.Item name="description" label="Описание">
          <Input.TextArea rows={4} maxLength={2000} />
        </Form.Item>
        <div className="form-grid">
          <Form.Item name="started_at" label="Дата начала">
            <Input type="date" />
          </Form.Item>
          <Form.Item name="finished_at" label="Дата завершения">
            <Input type="date" />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  )
}
