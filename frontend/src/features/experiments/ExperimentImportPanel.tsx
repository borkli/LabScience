import {
  CheckCircleOutlined,
  DeleteOutlined,
  FileExcelOutlined,
  FolderOpenOutlined,
  InboxOutlined,
} from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Popconfirm, Tag, Typography, Upload, message } from 'antd'
import type { UploadProps } from 'antd'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Dataset, DatasetTemplate, SourceFile, SourceFilePreviewSheet } from '../../api/imports'
import {
  archiveSourceFile,
  createExperimentDataset,
  getExperimentDatasets,
  getExperimentSourceFiles,
  getTemplates,
  uploadExperimentSourceFile,
} from '../../api/imports'

type ExperimentImportPanelProps = {
  experimentId: string
  studyId: string
}

type UploadRequestOptions = Parameters<NonNullable<UploadProps['customRequest']>>[0]

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatFileSize(sizeBytes: number) {
  if (sizeBytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`
  }

  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
}

function getParseStatusTag(status: SourceFile['parse_status']) {
  if (status === 'parsed') {
    return <Tag color="success">Обработан</Tag>
  }

  if (status === 'failed') {
    return <Tag color="error">Ошибка</Tag>
  }

  return <Tag color="default">Загружен</Tag>
}

function formatSheetName(sheetName: string, index: number) {
  const cleanName = sheetName
    .replace(/\s*-\s*[TТ]аблица\s*\d+\s*$/iu, '')
    .replace(/\s+/g, ' ')
    .trim()

  return `${index + 1}. ${cleanName || sheetName}`
}

export function ExperimentImportPanel({ experimentId, studyId }: ExperimentImportPanelProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [messageApi, messageContext] = message.useMessage()
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null)
  const [selectedSheetName, setSelectedSheetName] = useState<string | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)

  const sourceFilesQuery = useQuery({
    queryKey: ['experiment-source-files', experimentId],
    queryFn: () => getExperimentSourceFiles(experimentId),
    enabled: Boolean(experimentId),
  })

  const datasetsQuery = useQuery({
    queryKey: ['experiment-datasets', experimentId],
    queryFn: () => getExperimentDatasets(experimentId),
    enabled: Boolean(experimentId),
  })

  const templatesQuery = useQuery({
    queryKey: ['templates', studyId],
    queryFn: () => getTemplates({ study_id: studyId }),
    enabled: Boolean(studyId),
  })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadExperimentSourceFile(experimentId, file),
    onSuccess: async (sourceFile) => {
      await queryClient.invalidateQueries({ queryKey: ['experiment-source-files', experimentId] })
      await queryClient.invalidateQueries({ queryKey: ['experiment-datasets', experimentId] })
      setSelectedFileId(sourceFile.id)
      setSelectedSheetName(sourceFile.preview_metadata.sheets[0]?.name ?? null)
      messageApi.success('Файл загружен')
    },
    onError: () => {
      messageApi.error('Не удалось загрузить файл')
    },
  })

  const createDatasetMutation = useMutation({
    mutationFn: (payload: { source_file_id: string; sheet_name: string; template_id?: string }) =>
      createExperimentDataset(experimentId, payload),
    onSuccess: async (dataset) => {
      await queryClient.invalidateQueries({ queryKey: ['experiment', experimentId] })
      await queryClient.invalidateQueries({ queryKey: ['experiment-datasets', experimentId] })
      navigate(`/datasets/${dataset.id}/mapping`)
    },
    onError: () => {
      messageApi.error('Не удалось открыть шаблон')
    },
  })

  const archiveSourceFileMutation = useMutation({
    mutationFn: (sourceFileId: string) => archiveSourceFile(sourceFileId),
    onSuccess: async (_, sourceFileId) => {
      await queryClient.invalidateQueries({ queryKey: ['experiment-source-files', experimentId] })
      await queryClient.invalidateQueries({ queryKey: ['experiment-datasets', experimentId] })
      if (selectedFileId === sourceFileId) {
        const remainingFiles = sourceFiles.filter((sourceFile) => sourceFile.id !== sourceFileId)
        setSelectedFileId(remainingFiles[0]?.id ?? null)
        setSelectedSheetName(remainingFiles[0]?.preview_metadata.sheets[0]?.name ?? null)
      }
      messageApi.success('Файл удален из рабочей области')
    },
    onError: () => {
      messageApi.error('Не удалось удалить файл')
    },
  })

  const sourceFiles = sourceFilesQuery.data?.results ?? []
  const datasets = datasetsQuery.data?.results ?? []
  const selectedFile = sourceFiles.find((sourceFile) => sourceFile.id === selectedFileId) ?? sourceFiles[0] ?? null
  const selectedSheets = selectedFile?.preview_metadata.sheets ?? []
  const selectedSheet = selectedSheets.find((sheet) => sheet.name === selectedSheetName) ?? selectedSheets[0] ?? null

  const uploadProps: UploadProps = {
    accept: '.xlsx',
    multiple: true,
    showUploadList: false,
    customRequest: async ({ file, onError, onSuccess }: UploadRequestOptions) => {
      try {
        await uploadMutation.mutateAsync(file as File)
        onSuccess?.({}, new XMLHttpRequest())
      } catch (error) {
        onError?.(error as Error)
      }
    },
  }

  function handleSelectFile(sourceFileId: string) {
    const nextFile = sourceFiles.find((sourceFile) => sourceFile.id === sourceFileId)
    setSelectedFileId(sourceFileId)
    setSelectedSheetName(nextFile?.preview_metadata.sheets[0]?.name ?? null)
  }

  function handleSelectSheet(sheet: SourceFilePreviewSheet) {
    setSelectedSheetName(sheet.name)
  }

  function handleProceedToMapping() {
    if (!selectedFile || !selectedSheet) {
      return
    }

    const existingDataset = findExistingDataset(datasets, selectedFile.id, selectedSheet.name)
    if (existingDataset) {
      navigate(`/datasets/${existingDataset.id}/mapping`)
      return
    }

    createDatasetMutation.mutate({
      source_file_id: selectedFile.id,
      sheet_name: selectedSheet.name,
      template_id: selectedTemplateId ?? undefined,
    })
  }

  const fileCountLabel = selectedFile?.preview_metadata.sheet_count
    ? `${selectedFile.preview_metadata.sheet_count} ${
        selectedFile.preview_metadata.sheet_count === 1 ? 'лист' : selectedFile.preview_metadata.sheet_count < 5 ? 'листа' : 'листов'
      }`
    : null

  const templates = templatesQuery.data?.results ?? []

  return (
    <>
      {messageContext}
      <div className="import-panel">
        <div className="import-panel__header">
          <Typography.Title level={4} className="panel-title">
            Шаблоны
          </Typography.Title>
          <Upload {...uploadProps}>
            <Button type="primary" icon={<InboxOutlined />} loading={uploadMutation.isPending}>
              Загрузить файл
            </Button>
          </Upload>
        </div>

        {sourceFilesQuery.isError ? (
          <Alert
            type="error"
            showIcon
            message="Не удалось загрузить список файлов"
            description="Повторите запрос или попробуйте загрузить файл снова."
          />
        ) : null}

        <div className="import-panel__content import-panel__content--compact">
          <div className="import-files">
            <div className="import-files__list">
              <div className="import-files__header">
                <div className="import-files__section-title">Файлы</div>
              </div>

              {!sourceFilesQuery.isError && sourceFiles.length === 0 ? (
                <div className="import-empty-state">
                  <div className="compact-empty">
                    <InboxOutlined />
                    <span>Файлы пока не загружены</span>
                  </div>
                </div>
              ) : null}

              {sourceFiles.map((sourceFile) => {
                const isActive = selectedFile?.id === sourceFile.id
                return (
                  <div
                    key={sourceFile.id}
                    role="button"
                    tabIndex={0}
                    className={isActive ? 'import-file-card import-file-card--active' : 'import-file-card'}
                    onClick={() => handleSelectFile(sourceFile.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        handleSelectFile(sourceFile.id)
                      }
                    }}
                  >
                    <div className="import-file-card__main">
                      <div className="import-file-card__icon">
                        <FileExcelOutlined />
                      </div>
                      <div className="import-file-card__meta">
                        <div className="import-file-card__name" title={sourceFile.original_name}>
                          {sourceFile.original_name}
                        </div>
                        <div className="import-file-card__subline">
                          <span>{formatFileSize(sourceFile.size_bytes)}</span>
                          <span>{sourceFile.preview_metadata.sheet_count} листов</span>
                          <span>{formatDateTime(sourceFile.created_at)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="import-file-card__aside">
                      {getParseStatusTag(sourceFile.parse_status)}
                      <Popconfirm
                        title="Вы уверены?"
                        description="Это действие невозможно отменить. Уже созданные настройки останутся в истории эксперимента."
                        okText="Удалить"
                        cancelText="Отмена"
                        okButtonProps={{ danger: true }}
                        onConfirm={() => archiveSourceFileMutation.mutate(sourceFile.id)}
                      >
                        <Button
                          type="text"
                          danger
                          size="small"
                          icon={<DeleteOutlined />}
                          aria-label="Удалить файл"
                          onClick={(event) => event.stopPropagation()}
                        />
                      </Popconfirm>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="sheet-preview">
            <div className="sheet-preview__header">
              <div>
                <div className="sheet-preview__label">Предпросмотр листов</div>
                {selectedFile ? <div className="sheet-preview__title">{selectedFile.original_name}</div> : null}
              </div>
              <div className="sheet-preview__meta">
                {fileCountLabel ? <Typography.Text>{fileCountLabel}</Typography.Text> : null}
                {selectedFile ? getParseStatusTag(selectedFile.parse_status) : null}
              </div>
            </div>

            {!selectedFile ? (
              <div className="sheet-preview__empty">Листы появятся после загрузки файла.</div>
            ) : (
              <div className="sheet-preview__body">
                <div className="sheet-preview__controls">
                  <label className="field-group">
                    <span className="field-group__label">Шаблон</span>
                    <select
                      className="field-group__native-select"
                      value={selectedTemplateId ?? ''}
                      onChange={(event) => setSelectedTemplateId(event.target.value || null)}
                    >
                      <option value="">Без шаблона</option>
                      {templates.map((template: DatasetTemplate) => (
                        <option key={template.id} value={template.id}>
                          {template.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="sheet-preview__list">
                  {selectedSheets.map((sheet, index) => {
                    const isSelected = selectedSheet?.name === sheet.name
                    return (
                      <button
                        key={sheet.name}
                        type="button"
                        className={isSelected ? 'sheet-card sheet-card--active' : 'sheet-card'}
                        onClick={() => handleSelectSheet(sheet)}
                      >
                        <div className="sheet-card__name" title={sheet.name}>
                          {formatSheetName(sheet.name, index)}
                        </div>
                        <div className="sheet-card__meta">
                          <span>{sheet.max_row} строк</span>
                          <span>{sheet.max_column} колонок</span>
                        </div>
                        {isSelected ? <CheckCircleOutlined className="sheet-card__check" /> : null}
                      </button>
                    )
                  })}
                </div>

                <div className="sheet-preview__details">
                  {selectedSheet ? (
                    <div className="sheet-preview__footer">
                      <Button type="primary" icon={<FolderOpenOutlined />} onClick={handleProceedToMapping}>
                        Настроить шаблон
                      </Button>
                    </div>
                  ) : (
                    <div className="sheet-preview__empty">В workbook нет доступных листов.</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

function findExistingDataset(datasets: Dataset[], sourceFileId: string, sheetName: string) {
  return datasets.find(
    (dataset) =>
      dataset.source_file_id === sourceFileId &&
      dataset.sheet_name === sheetName &&
      dataset.status !== 'failed',
  )
}
