import { ShieldCheck } from 'lucide-react'
import { Badge, Table, Toggle } from '@/components/elements'
import { COMPANY_TOGGLEABLE_PERMISSIONS } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { toggleCompanyPermission } from '@/redux/slices/permissionsSlice'
import { addToast } from '@/redux/slices/toastsSlice'

export default function AccessControlPage() {
  const dispatch = useDispatch()
  const companies = useSelector((s) => s.users.companies)
  const companyPermissions = useSelector((s) => s.permissions.companyPermissions)

  const handleToggle = (company, perm) => {
    const current = companyPermissions[company.id]?.[perm.key] !== false
    dispatch(toggleCompanyPermission(company.id, perm.key))
    dispatch(addToast({
      title: `${perm.label} ${current ? 'disabled' : 'enabled'}`,
      message: `Updated live for ${company.name}.`,
      type: 'info',
    }))
  }

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small">Tenant Access Control</h1>
          <p className="text-body mt-0-5-secondary">
            Toggle feature capabilities per company. Changes propagate to the Admin UI immediately.
          </p>
        </div>
        <Badge tone="indigo">
          <ShieldCheck className="icon-sm" /> Live Policy Matrix
        </Badge>
      </div>

      <div className="table-card-small">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'permission',
                label: 'Capability / Permission',
                headerClassName: 'p-4x6 access-control-capability-permission-table-heading',
                className: 'p-4x6',
                render: (perm) => (
                  <>
                    <div className="text-body medium text-strong-2">{perm.label}</div>
                    <div className="text-small text-faint mt-0-5 code-text">{perm.key}</div>
                  </>
                ),
              },
              ...companies.map((comp) => ({
                key: comp.id,
                label: (
                  <>
                    <div className="text-semibold">{comp.name}</div>
                    <div className="text-11px mt-0-5 normal">{comp.plan} Plan</div>
                  </>
                ),
                headerClassName: 'p-4x6 text-center access-control-name-table-heading',
                className: 'p-4x6 text-center',
                render: (perm) => (
                  <Toggle
                    aria-label={`${perm.label} for ${comp.name}`}
                    checked={companyPermissions[comp.id]?.[perm.key] !== false}
                    onChange={() => handleToggle(comp, perm)}
                  />
                ),
              })),
            ]}
            data={COMPANY_TOGGLEABLE_PERMISSIONS}
            rowKey="key"
            headerRowClassName="text-small-semibold-white askeva-table-head"
          />
        </div>
      </div>
    </div>
  )
}
