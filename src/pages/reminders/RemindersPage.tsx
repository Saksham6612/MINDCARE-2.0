import React, { useEffect, useState } from 'react'
import { Plus, Bell, Pencil, Trash2, Info } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useLanguage } from '@/i18n'
import { getRemindersForUser, upsertReminder, deleteReminder } from '@/services/dataService'
import { formatShortDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import type { Reminder } from '@/types'

export const RemindersPage: React.FC = () => {
  const { user } = useAuth()
  const { t, language } = useLanguage()

  const [reminders, setReminders] = useState<Reminder[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | undefined>(undefined)

  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [time, setTime] = useState('09:30')
  const [formError, setFormError] = useState('')

  const targetUserId = user?.id || ''

  const loadReminders = async () => {
    if (!targetUserId) return
    setLoading(true)
    const list = await getRemindersForUser(targetUserId)
    setReminders(list)
    setLoading(false)
  }

  useEffect(() => {
    loadReminders()
  }, [targetUserId])

  const openNew = () => {
    setEditingId(undefined)
    setTitle('')
    setNotes('')
    setDate(new Date().toISOString().slice(0, 10))
    setTime('09:30')
    setFormError('')
    setShowForm(true)
  }

  const openEdit = (r: Reminder) => {
    setEditingId(r.id)
    setTitle(r.title)
    setNotes(r.notes || '')
    setDate(r.date)
    setTime(r.time)
    setFormError('')
    setShowForm(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !date || !time) {
      setFormError(t.auth.errorRequired)
      return
    }
    const existing = reminders.find((r) => r.id === editingId)
    await upsertReminder({
      id: editingId,
      user_id: targetUserId,
      title: title.trim(),
      notes: notes.trim() || undefined,
      date,
      time,
      enabled: existing ? existing.enabled : true,
    })
    setShowForm(false)
    await loadReminders()
  }

  const handleToggle = async (r: Reminder) => {
    await upsertReminder({
      id: r.id,
      user_id: r.user_id,
      title: r.title,
      notes: r.notes,
      date: r.date,
      time: r.time,
      enabled: !r.enabled,
    })
    await loadReminders()
  }

  const handleDelete = async (id: string) => {
    await deleteReminder(id)
    await loadReminders()
  }

  return (
    <div className="space-y-7 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-[#252238]">
            {t.reminders.title}
          </h1>
          <p className="text-[18px] text-[#56526A]">{t.reminders.subtitle}</p>
        </div>
        <Button size="lg" onClick={openNew}>
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>{t.reminders.addBtn}</span>
        </Button>
      </div>

      {showForm && (
        <Card className="border-2 border-[#EDE8F7]">
          <CardContent className="p-6 space-y-5">
            <h2 className="text-[22px] font-bold text-[#252238]">
              {editingId ? t.reminders.editTitle : t.reminders.newTitle}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <Input
                label={t.reminders.titleLabel}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.reminders.titlePlaceholder}
                required
              />
              <Input
                label={t.reminders.notesLabel}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.reminders.notesPlaceholder}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={t.reminders.dateLabel}
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
                <Input
                  label={t.reminders.timeLabel}
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </div>

              {formError && (
                <p role="alert" className="text-[15px] font-medium text-[#C94A4A]">
                  {formError}
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <Button type="submit" size="lg">
                  {t.app.save}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setShowForm(false)}
                >
                  {t.app.cancel}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-6 space-y-4">
          <h2 className="text-[21px] font-bold text-[#252238]">{t.reminders.upcoming}</h2>

          {loading ? (
            <p className="text-[17px] text-[#777487]">{t.app.loading}</p>
          ) : reminders.length === 0 ? (
            <p className="text-[17px] text-[#777487] py-4">{t.reminders.empty}</p>
          ) : (
            <ul className="divide-y divide-[#E8E5EF]">
              {reminders.map((r) => (
                <li
                  key={r.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        r.enabled
                          ? 'bg-[#EDE8F7] text-[#55418D]'
                          : 'bg-[#F3F2F8] text-[#777487]'
                      }`}
                    >
                      <Bell className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[18px] font-semibold text-[#252238]">
                          {r.title}
                        </span>
                        <Badge variant={r.enabled ? 'success' : 'neutral'}>
                          {r.enabled ? t.reminders.enabled : t.reminders.disabled}
                        </Badge>
                      </div>
                      <p className="text-[15px] text-[#56526A]">
                        {formatShortDate(r.date, language)} • {r.time}
                      </p>
                      {r.notes && <p className="text-[15px] text-[#777487]">{r.notes}</p>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="md"
                      onClick={() => handleToggle(r)}
                      aria-pressed={r.enabled}
                    >
                      {r.enabled ? t.reminders.disabled : t.reminders.enabled}
                    </Button>
                    <Button
                      variant="outline"
                      size="md"
                      onClick={() => openEdit(r)}
                      aria-label={`${t.app.edit} ${r.title}`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="md"
                      onClick={() => handleDelete(r.id)}
                      aria-label={`${t.app.delete} ${r.title}`}
                    >
                      <Trash2 className="h-4 w-4 text-[#C94A4A]" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="flex items-start gap-3 rounded-xl border border-[#E8E5EF] bg-white px-4 py-3.5 text-[15px] text-[#56526A]">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#55418D]" aria-hidden="true" />
        <p>{t.reminders.localNotice}</p>
      </div>
    </div>
  )
}
