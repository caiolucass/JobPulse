import { t } from '../../../application/i18n.js';
import { useStore } from '../../../application/store.js';
import { isAdmin } from '../../../domain/roles.js';
import { Panel } from '../../components/basics.jsx';

/**
 * Só o administrador vê esta seção (spec 038). A entrada é aberta, então aqui não há lista de
 * usuários nem pedidos para decidir: é só o registro do papel. O servidor confere o papel em
 * /api/me; usuário comum não recebe esta seção nem qualquer lista de contas.
 */
export function AdminPanel() {
  const { account } = useStore();
  if (!isAdmin(account?.user)) return null;
  return (
    <Panel id="acesso" title={t('Administração')}>
      <p>{t('Só você, como administrador, vê esta parte.')}</p>
      <p>
        {t(
          'A entrada está aberta: qualquer pessoa entra com Google, GitHub ou conta pessoal confirmada, sem liberação nem pedido de acesso. Cada conta vê só as próprias vagas, currículos e avisos.',
        )}
      </p>
    </Panel>
  );
}
