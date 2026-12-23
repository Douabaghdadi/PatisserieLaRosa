const KEY = 'redirectAfterLogin';

// sessionStorage survit aussi à l'aller-retour Google / Facebook
export const setLoginRedirect = (path: string) => sessionStorage.setItem(KEY, path);

export const takeLoginRedirect = () => {
  const path = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  return path;
};
