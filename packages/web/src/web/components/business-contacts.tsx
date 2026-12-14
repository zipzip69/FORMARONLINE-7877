import { Mail, MapPin, Phone, Smartphone } from "lucide-react";

export function BusinessContacts() {
  return <address className="business-contacts">
    <div><MapPin size={19} aria-hidden="true"/><span>Rua Gonçalo Cristóvão, n.º 185, R/C<br/>4000-269 Porto</span></div>
    <div><Mail size={19} aria-hidden="true"/><span><a href="mailto:geral@formaronline.pt">geral@formaronline.pt</a></span></div>
    <div><Phone size={19} aria-hidden="true"/><span><a href="tel:+351223197000">223 197 000</a><small>Chamada para a rede fixa nacional.</small></span></div>
    <div><Smartphone size={19} aria-hidden="true"/><span><a href="tel:+351910306565">910 306 565</a><small>Apoio à plataforma · Chamada para a rede móvel nacional.</small></span></div>
  </address>;
}
