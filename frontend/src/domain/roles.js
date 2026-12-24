// Papel da conta, como o servidor informa: o dono da instalação é o administrador.
export const isAdmin = (user) => !!user && (user.role === 'admin' || user.owner === true);
export const roleLabel = (user) => (isAdmin(user) ? 'Administrador' : 'Usuário');
