/**
 * Registrar API Abstraction Layer
 *
 * Provides a unified interface for domain operations across
 * GoDaddy, Namecheap, and CIRA registrar APIs.
 */

export interface DomainAvailability {
  domain: string;
  available: boolean;
  price?: number;
  currency?: string;
  premium?: boolean;
  registrar: string;
}

export interface RegistrationResult {
  success: boolean;
  orderId?: string;
  error?: string;
  registrar: string;
}

interface RegistrarConfig {
  apiKey: string;
  apiSecret?: string;
}

abstract class BaseRegistrar {
  abstract name: string;
  protected config: RegistrarConfig;

  constructor(config: RegistrarConfig) {
    this.config = config;
  }

  abstract checkAvailability(domain: string): Promise<DomainAvailability>;
  abstract registerDomain(domain: string, years?: number): Promise<RegistrationResult>;
  abstract getPrice(domain: string): Promise<number | null>;
}

class GoDaddyRegistrar extends BaseRegistrar {
  name = "GoDaddy";

  async checkAvailability(domain: string): Promise<DomainAvailability> {
    try {
      const res = await fetch(
        `https://api.godaddy.com/v1/domains/available?domain=${domain}`,
        {
          headers: {
            Authorization: `sso-key ${this.config.apiKey}:${this.config.apiSecret}`,
          },
        }
      );
      const data = await res.json();
      return {
        domain,
        available: data.available,
        price: data.price ? data.price / 1000000 : undefined, // GoDaddy returns price in micro-units
        currency: data.currency || "USD",
        premium: data.definitive === false,
        registrar: this.name,
      };
    } catch {
      return { domain, available: false, registrar: this.name };
    }
  }

  async registerDomain(domain: string, years: number = 1): Promise<RegistrationResult> {
    try {
      const res = await fetch("https://api.godaddy.com/v1/domains/purchase", {
        method: "POST",
        headers: {
          Authorization: `sso-key ${this.config.apiKey}:${this.config.apiSecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          domain,
          period: years,
          nameServers: ["ns1.domainfolio.com", "ns2.domainfolio.com"],
          renewAuto: false,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        return { success: true, orderId: data.orderId?.toString(), registrar: this.name };
      }
      return { success: false, error: data.message || "Registration failed", registrar: this.name };
    } catch (e) {
      return { success: false, error: String(e), registrar: this.name };
    }
  }

  async getPrice(domain: string): Promise<number | null> {
    const availability = await this.checkAvailability(domain);
    return availability.price || null;
  }
}

class NamecheapRegistrar extends BaseRegistrar {
  name = "Namecheap";

  async checkAvailability(domain: string): Promise<DomainAvailability> {
    try {
      const [sld, ...tldParts] = domain.split(".");
      const tld = tldParts.join(".");
      const res = await fetch(
        `https://api.namecheap.com/xml.response?ApiUser=${this.config.apiKey}&ApiKey=${this.config.apiSecret}&UserName=${this.config.apiKey}&ClientIp=0.0.0.0&Command=namecheap.domains.check&DomainList=${domain}`
      );
      const text = await res.text();
      const available = text.includes('Available="true"');
      return { domain, available, registrar: this.name };
    } catch {
      return { domain, available: false, registrar: this.name };
    }
  }

  async registerDomain(domain: string, years: number = 1): Promise<RegistrationResult> {
    // Namecheap registration API call
    return { success: false, error: "Connect Namecheap account in settings", registrar: this.name };
  }

  async getPrice(domain: string): Promise<number | null> {
    return null; // Namecheap pricing requires API call
  }
}

class CIRARegistrar extends BaseRegistrar {
  name = "CIRA";

  async checkAvailability(domain: string): Promise<DomainAvailability> {
    try {
      // CIRA EPP/REST API for .ca domains
      const res = await fetch(`https://api.cira.ca/registry/v1/domains/${domain}/availability`, {
        headers: { Authorization: `Bearer ${this.config.apiKey}` },
      });
      const data = await res.json();
      return {
        domain,
        available: data.status === "available",
        price: 15, // Standard .ca registration price
        currency: "CAD",
        registrar: this.name,
      };
    } catch {
      return { domain, available: false, registrar: this.name };
    }
  }

  async registerDomain(domain: string, years: number = 1): Promise<RegistrationResult> {
    return { success: false, error: "Connect CIRA account in settings", registrar: this.name };
  }

  async getPrice(): Promise<number | null> {
    return 15; // Standard .ca price
  }
}

/**
 * Get a registrar instance by name
 */
export function getRegistrar(
  name: string,
  config: RegistrarConfig
): BaseRegistrar {
  switch (name.toUpperCase()) {
    case "GODADDY":
      return new GoDaddyRegistrar(config);
    case "NAMECHEAP":
      return new NamecheapRegistrar(config);
    case "CIRA":
      return new CIRARegistrar(config);
    default:
      throw new Error(`Unknown registrar: ${name}`);
  }
}

/**
 * Check availability across multiple registrars
 */
export async function checkAvailabilityMulti(
  domain: string,
  registrarConfigs: Array<{ name: string; config: RegistrarConfig }>
): Promise<DomainAvailability[]> {
  const results = await Promise.allSettled(
    registrarConfigs.map(({ name, config }) => {
      const registrar = getRegistrar(name, config);
      return registrar.checkAvailability(domain);
    })
  );

  return results
    .filter((r): r is PromiseFulfilledResult<DomainAvailability> => r.status === "fulfilled")
    .map((r) => r.value);
}
