import logoAniversario from '../assets/logoVk7.webp';
import logoOriginal from '../assets/logoVk.png';

const inicioLogoOriginal = new Date(2027, 0, 1);
export const usarLogoAniversario = Date.now() < inicioLogoOriginal.getTime();

export default usarLogoAniversario ? logoAniversario : logoOriginal;
