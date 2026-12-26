import type { Metadata } from "next";
import Link from "next/link";
import { MACBOOK_INSPECTION, MACSOMENOS_WARRANTY } from "@/lib/help-content";
import { pageMetadata } from "@/lib/seo-metadata";
import GuidePage, { GUIDES, GuideSection } from "../GuidePage";

const TITLE = "Cómo revisar una MacBook usada antes de comprarla";
const DESCRIPTION = "Pasos para revisar una MacBook usada: bloqueo de activación, ciclos y salud de la batería, diagnóstico de Apple, pantalla, teclado, puertos y garantía.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: GUIDES.revisar.href });

const link = "font-semibold text-[color:var(--accent-strong)] underline-offset-4 hover:underline";
const apple = (href: string, label: string) => <a href={href} target="_blank" rel="noopener noreferrer" className={link}>{label}</a>;

export default function RevisarMacbookUsadaPage() {
  return (
    <GuidePage
      path={GUIDES.revisar.href}
      title={TITLE}
      description={DESCRIPTION}
      lead="Lo primero es comprobar que la MacBook no esté vinculada a la cuenta de otra persona. Después revisa la batería, pasa el diagnóstico de Apple y mira con calma la pantalla, el teclado y los puertos. Sirve para cualquier MacBook, la compres donde la compres."
    >
      <GuideSection id="bloqueo" title="1. Que no esté vinculada a otra cuenta">
        <p>Si el dueño anterior dejó activada la función Buscar, la MacBook puede quedar con bloqueo de activación y no podrás configurarla como tuya. Pide al vendedor que desactive Buscar y cierre su sesión delante de ti: Ajustes del Sistema, su nombre, iCloud, Buscar Mac.</p>
        <p>Lo ideal es recibirla borrada, en la pantalla de bienvenida, y configurarla con tu propia cuenta antes de pagar. Más detalles en {apple("https://support.apple.com/es-lamt/102541", "Bloqueo de activación en la Mac (Apple)")}.</p>
      </GuideSection>
      <GuideSection id="bateria" title="2. Ciclos y salud de la batería">
        <p>Mantén pulsada la tecla Opción, abre el menú Apple y entra en Información del Sistema. En la sección de energía verás el número de ciclos y el estado de la batería.</p>
        <p>Cada modelo está diseñado para un número máximo de ciclos, y a partir de ahí se espera menos autonomía. Compara el dato con la {apple("https://support.apple.com/es-lamt/102888", "tabla de ciclos por modelo de Apple")}. Entre dos unidades iguales, menos ciclos y más salud suelen justificar una diferencia de precio.</p>
      </GuideSection>
      <GuideSection id="diagnostico" title="3. El diagnóstico de Apple">
        <p>Está incluido en la Mac y busca fallas de hardware. Apágala y desconecta los accesorios.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Con chip Apple (M1 o posterior):</strong> mantén pulsado el botón de encendido hasta que aparezcan las opciones de arranque, suéltalo y pulsa Comando + D.</li>
          <li><strong>Con procesador Intel:</strong> enciéndela y mantén pulsada la tecla D.</li>
        </ul>
        <p>Pasos completos en {apple("https://support.apple.com/es-lamt/102550", "Usar el Diagnóstico de Apple")}.</p>
      </GuideSection>
      <GuideSection id="exterior" title="4. Pantalla, teclado, puertos y sonido">
        <ul className="list-disc space-y-2 pl-5">
          <li>Pon un fondo blanco y otro negro a brillo máximo para ver manchas, líneas o píxeles apagados.</li>
          <li>Prueba todas las teclas y el lector de huella. Si el teclado es inglés, no tendrá la tecla ñ impresa.</li>
          <li>Conecta el cargador en cada puerto USB-C y comprueba que cargue.</li>
          <li>Prueba la cámara, el micrófono, los parlantes, el wifi y el Bluetooth.</li>
          <li>Revisa esquinas, bisagra y base: un golpe fuerte importa más que un rayón superficial.</li>
        </ul>
      </GuideSection>
      <GuideSection id="datos" title="5. Memoria, almacenamiento, garantía y accesorios">
        <p>En «Acerca de esta Mac» confirma el modelo, el chip y la memoria que te ofrecieron. En las MacBook con chip Apple la memoria no se amplía después, así que elígela pensando en los próximos años.</p>
        <p>Con el número de serie puedes consultar la garantía en {apple("https://checkcoverage.apple.com/", "la página de cobertura de Apple")}. Pregunta también si incluye cargador, cable y caja.</p>
      </GuideSection>
      <GuideSection id="macsomenos" title="Qué encuentras en una ficha de Macsomenos">
        <p>{MACBOOK_INSPECTION.join(" ")}</p>
        <p>En las MacBook usadas y Open Box mostramos la salud de la batería y los ciclos registrados, las fotos de los detalles estéticos y los accesorios que incluye esa unidad. Nuestra garantía: {MACSOMENOS_WARRANTY.charAt(0).toLowerCase() + MACSOMENOS_WARRANTY.slice(1)}</p>
        <p className="flex flex-wrap gap-x-5 gap-y-2"><Link href="/c/macbook?condition=Usado" className={link}>Ver MacBook usadas</Link><Link href={GUIDES.comprar.href} className={link}>{GUIDES.comprar.label}</Link><Link href="/preguntas-frecuentes" className={link}>Garantía, pagos y entregas</Link></p>
      </GuideSection>
    </GuidePage>
  );
}
