import { useState } from 'react'
import { Avatar, Badge, Button, Form, Input, Select } from '@/components/elements'
import { getRoleLabel } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { updateCurrentUser } from '@/redux/slices/authSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { setAvailability, updateUser } from '@/redux/slices/usersSlice'

export default function MyProfilePage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)

  const [name, setName] = useState(currentUser?.name || '')
  const [phone, setPhone] = useState(currentUser?.phone || '')

  if (!currentUser) return null

  const handleSave = (e) => {
    e.preventDefault()
    dispatch(updateUser(currentUser.id, { name: name.trim(), phone: phone.trim() }))
    dispatch(updateCurrentUser({ name: name.trim(), phone: phone.trim() }))
    dispatch(addToast({ title: 'Profile saved', message: 'Your profile details were updated.', type: 'success' }))
  }

  return (
    <div className="stack-xl full-width">
      <div>
        <h1 className="page-title">Agent Profile &amp; Availability</h1>
        <p className="text-body text-muted mt-0-5">Manage your contact details and live queue availability</p>
      </div>

      <div className="stack-lg rounded-4-border-80 p-6-bg-surface-shadow">
        <div className="row gap-4 border-bottom-light pb-4">
          <Avatar name={currentUser.name} size="lg" />
          <div>
            <div className="text-xl bold text-strong-2">{currentUser.name}</div>
            <div className="text-small text-muted">{currentUser.email}</div>
            <div className="row wrap-gap-2 mt-1-5">
              <Badge tone="emerald">{getRoleLabel(currentUser)}</Badge>
              {(currentUser.skills || []).map((sk) => (
                <Badge key={sk} tone="slate">{sk}</Badge>
              ))}
            </div>
          </div>
        </div>

        <Select
          label="Queue Availability Status"
          value={currentUser.availability || 'online'}
          onChange={(e) => {
            const val = e.target.value
            dispatch(setAvailability(currentUser.id, val))
            dispatch(updateCurrentUser({ availability: val }))
          }}
          options={[
            { value: 'online', label: 'Online (Available for Auto-Assign)' },
            { value: 'away', label: 'Away' },
            { value: 'busy', label: 'Busy' },
            { value: 'offline', label: 'Offline' },
          ]}
        />

        <Form onSubmit={handleSave} className="stack-md pt-2-border-top-light">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input label="Work Email (Read-Only)" value={currentUser.email} disabled />
          <Button type="submit">Save Profile</Button>
        </Form>
      </div>
    </div>
  )
}
