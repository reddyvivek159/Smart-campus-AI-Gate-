export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  const ax = err as {
    response?: { data?: { message?: string; errors?: { msg: string }[] } };
    message?: string;
  };
  const msgs = ax.response?.data?.errors?.map((e) => e.msg).join(', ');
  return msgs || ax.response?.data?.message || ax.message || fallback;
}
