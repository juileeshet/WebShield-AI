import re
from urllib.parse import urlparse

SUSPICIOUS_KEYWORDS = [
    'login', 'verify', 'account', 'bank', 'update', 'secure', 
    'webscr', 'signin', 'ebayisapi', 'paypal', 'admin', 'confirm',
    'security', 'banking', 'wallet', 'credential', 'auth', 'pass'
]

HIGH_RISK_TLDS = [
    '.tk', '.ml', '.ga', '.cf', '.gq', '.xyz', '.top', '.work', 
    '.click', '.buzz', '.info', '.site', '.online', '.cn', '.ru'
]

IP_PATTERN = re.compile(r'^(http|https)://(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?(?:/.*)?$', re.IGNORECASE)

def extract_features(url_str: str) -> dict:
    """
    Extracts 10 structural and lexical features from a raw URL string.
    Returns a dictionary of feature names to integer values (0 or 1, or numeric values).
    """
    url = url_str.strip()
    if not url.startswith(('http://', 'https://')):
        url = 'http://' + url

    try:
        parsed = urlparse(url)
        hostname = parsed.hostname or ''
        path = parsed.path or ''
        query = parsed.query or ''
    except Exception:
        hostname = url
        path = ''
        query = ''

    # Feature 1: URL Length (1 if >= 54 chars)
    url_length_flag = 1 if len(url_str) >= 54 else 0

    # Feature 2: Has '@' Symbol
    has_at_symbol = 1 if '@' in url_str else 0

    # Feature 3: Number of Subdomains
    hostname_parts = hostname.split('.')
    if hostname_parts and hostname_parts[0] in ['www', 'www2', 'www3']:
        hostname_parts = hostname_parts[1:]
    num_subdomains = max(0, len(hostname_parts) - 2)
    subdomain_flag = 1 if num_subdomains >= 2 else (0.5 if num_subdomains == 1 else 0)

    # Feature 4: Has Prefix/Suffix (hyphen in domain)
    has_prefix_suffix = 1 if '-' in hostname else 0

    # Feature 5: Has IP Address
    has_ip_address = 1 if IP_PATTERN.match(url) or re.search(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', hostname) else 0

    # Feature 6: Missing HTTPS Protocol
    no_https = 0 if url_str.lower().startswith('https://') else 1

    # Feature 7: Has Suspicious Keyword in Path/Query/Hostname
    full_url_lower = url_str.lower()
    has_suspicious_keyword = 1 if any(kw in full_url_lower for kw in SUSPICIOUS_KEYWORDS) else 0

    # Feature 8: URL Path Depth
    path_segments = [p for p in path.split('/') if p]
    url_depth = len(path_segments)
    depth_flag = 1 if url_depth >= 4 else 0

    # Feature 9: Double Slash Redirect
    has_double_slash = 1 if url.find('//', 8) != -1 else 0

    # Feature 10: TLD Risk
    tld_risk = 1 if any(hostname.lower().endswith(tld) for tld in HIGH_RISK_TLDS) else 0

    # Binary / ML numerical vector representation
    vector = [
        url_length_flag,
        has_at_symbol,
        1 if num_subdomains >= 1 else 0,
        has_prefix_suffix,
        has_ip_address,
        no_https,
        has_suspicious_keyword,
        depth_flag,
        has_double_slash,
        tld_risk
    ]

    details = {
        'url_length': len(url_str),
        'url_length_flag': url_length_flag,
        'has_at_symbol': has_at_symbol,
        'num_subdomains': num_subdomains,
        'subdomain_flag': 1 if num_subdomains >= 1 else 0,
        'has_prefix_suffix': has_prefix_suffix,
        'has_ip_address': has_ip_address,
        'no_https': no_https,
        'has_suspicious_keyword': has_suspicious_keyword,
        'url_depth': url_depth,
        'has_double_slash': has_double_slash,
        'tld_risk': tld_risk,
        'vector': vector
    }

    return details

FEATURE_NAMES = [
    'URL_Length',
    'Has_At_Symbol',
    'Num_Subdomains',
    'Has_Prefix_Suffix',
    'Has_IP_Address',
    'No_HTTPS',
    'Has_Suspicious_Keyword',
    'Path_Depth',
    'Double_Slash_Redirect',
    'High_Risk_TLD'
]
