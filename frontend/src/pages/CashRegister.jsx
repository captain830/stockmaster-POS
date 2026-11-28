import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Wallet, Lock, Unlock, TrendingUp } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';
import Badge from '../components/ui/Badge.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Modal from '../components/ui/Modal.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { cashRegisterApi } from '../services/saleApi.js';
import { money, dateTime } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

export default function CashRegister() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';

  const [openingCash, setOpeningCash] = useState('');
  const [closeOpen, setCloseOpen] = useState(false);
  const [actualCash, setActualCash] = useState('');
  const [closeNotes, setCloseNotes] = useState('');

  const { data: openData } = useQuery({
    queryKey: ['cash-open'],
    queryFn: cashRegisterApi.getOpen,
    refetchInterval: 30000,
  });

  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ['cash-sessions'],
    queryFn: () => cashRegisterApi.sessions({ limit: 20 }),
  });

  const openMut = useMutation({
    mutationFn: (cash) => cashRegisterApi.open(cash),
    onSuccess: () => {
      toast.success('Register opened');
      setOpeningCash('');
      qc.invalidateQueries({ queryKey: ['cash-open'] });
      qc.invalidateQueries({ queryKey: ['cash-sessions'] });
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const closeMut = useMutation({
    mutationFn: ({ id, cash, notes }) => cashRegisterApi.close(id, cash, notes),
    onSuccess: (res) => {
      const v = Number(res.session.variance);
      if (v === 0) toast.success('Closed — perfect match!');
      else if (v > 0) toast.success(`Closed — over by ${money(v, currency)}`);
      else toast.warning(`Closed — short by ${money(Math.abs(v), currency)}`);
      setCloseOpen(false);
      setActualCash('');
      setCloseNotes('');
      qc.invalidateQueries({ queryKey: ['cash-open'] });
      qc.invalidateQueries({ queryKey: ['cash-sessions'] });
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Close failed'),
  });

  const session = openData?.session;

  const columns = [
    {
      key: 'openedAt',
      header: 'Opened',
      render: (s) => dateTime(s.openedAt),
    },
    { key: 'cashier', header: 'Cashier', render: (s) => s.user?.fullName },
    { key: 'branch', header: 'Branch', render: (s) => s.branch?.name },
    { key: 'opening', header: 'Opening', render: (s) => money(s.openingCash, currency) },
    { key: 'expected', header: 'Expected', render: (s) => money(s.expectedCash, currency) },
    { key: 'actual', header: 'Actual', render: (s) => money(s.actualCash, currency) },
    {
      key: 'variance',
      header: 'Variance',
      render: (s) => {
        const v = Number(s.variance);
        return (
          <span className={v === 0 ? 'text-green-600' : v > 0 ? 'text-blue-600' : 'text-red-600'}>
            {money(v, currency)}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <Badge variant={s.status === 'OPEN' ? 'success' : 'default'}>{s.status}</Badge>,
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
      <PageHeader
        title="Cash Register"
        subtitle="Open your shift, cash in/out, close and reconcile"
      />

      {/* Active Session Card */}
      {session ? (
        <Card>
          <CardBody>
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-green-100 text-green-700 p-2">
                  <Unlock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold">Register is open</h3>
                  <p className="text-sm text-muted-foreground">
                    Opened {dateTime(session.openedAt)} with {money(session.openingCash, currency)}
                  </p>
                </div>
              </div>
              <Button variant="danger" onClick={() => setCloseOpen(true)}>
                <Lock className="h-4 w-4 mr-2" /> Close Register
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody>
            <div className="flex items-start gap-3 mb-4">
              <div className="rounded-lg bg-muted p-2">
                <Lock className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-semibold">Open your register</h3>
                <p className="text-sm text-muted-foreground">
                  Count your starting cash to begin your shift
                </p>
              </div>
            </div>
            <div className="flex gap-2 items-end">
              <div className="flex-1 max-w-xs">
                <Label>Opening Cash ({currency})</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  placeholder="e.g. 500"
                />
              </div>
              <Button
                onClick={() => openMut.mutate(Number(openingCash))}
                disabled={!openingCash || openMut.isPending}
              >
                {openMut.isPending ? 'Opening…' : 'Open Register'}
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* History */}
      <Card>
        <CardBody>
          <h3 className="font-semibold mb-3">Session History</h3>
          {!sessionsLoading && sessionsData?.items?.length === 0 ? (
            <EmptyState icon={Wallet} title="No sessions yet" description="Open a register to start your shift" />
          ) : (
            <DataTable columns={columns} data={sessionsData?.items || []} loading={sessionsLoading} />
          )}
        </CardBody>
      </Card>

      {/* Close Modal */}
      <Modal open={closeOpen} onClose={() => setCloseOpen(false)} title="Close Register">
        <div className="space-y-4">
          <div className="bg-muted p-4 rounded-lg space-y-1 text-sm">
            <div className="flex justify-between"><span>Opening Cash</span><span>{money(session?.openingCash || 0, currency)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Expected Cash in Drawer</span><span>{money(session?.expectedCash || 0, currency)}</span></div>
          </div>
          <div>
            <Label>Actual Cash Counted</Label>
            <Input
              type="number"
              step="0.01"
              autoFocus
              value={actualCash}
              onChange={(e) => setActualCash(e.target.value)}
              placeholder="Enter cash you physically counted"
            />
          </div>
          <div>
            <Label>Notes</Label>
            <Input value={closeNotes} onChange={(e) => setCloseNotes(e.target.value)} placeholder="Any observations?" />
          </div>
          {actualCash && (
            <div className="p-3 rounded-lg border">
              <span className="text-sm text-muted-foreground">Variance: </span>
              <span className={`font-bold ${
                Number(actualCash) - Number(session?.expectedCash || 0) === 0 ? 'text-green-600'
                : Number(actualCash) > Number(session?.expectedCash || 0) ? 'text-blue-600'
                : 'text-red-600'
              }`}>
                {money(Number(actualCash) - Number(session?.expectedCash || 0), currency)}
              </span>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCloseOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              disabled={!actualCash || closeMut.isPending}
              onClick={() => closeMut.mutate({ id: session.id, cash: Number(actualCash), notes: closeNotes })}
            >
              {closeMut.isPending ? 'Closing…' : 'Close & Reconcile'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}