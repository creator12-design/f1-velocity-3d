"""Opt-in local Wi-Fi server. Run from the same directory as app.py."""
import argparse
import ipaddress
import socket
from app import app

def private_address(address):
    ip = ipaddress.IPv4Address(address)
    return any(ip in ipaddress.ip_network(net) for net in
               ('192.168.0.0/16', '10.0.0.0/8', '172.16.0.0/12'))

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ip', help='Private IPv4 address of this PC')
    args = parser.parse_args()
    addresses = [args.ip] if args.ip else socket.gethostbyname_ex(socket.gethostname())[2]
    choices = list(dict.fromkeys(a for a in addresses if private_address(a)))
    if not choices:
        parser.error('Connect to Wi-Fi. Run ipconfig and use mobile.py --ip YOUR_WIFI_IPV4')
    if len(choices)>1:
        for i, addr in enumerate(choices,1):
            print(i,addr)
        choice = input('Select the Wi-Fi address number shown by ipconfig: ')
        if not choice.isdigit() or not 1 <= int(choice) <= len(choices):
            parser.error('Invalid address selection')
        choices = [choices[int(choice)-1]]
    print('Use a trusted private network. Connected players share settings and scores.')
    print(f'Open http://{choices[0]}:5050 on your phone. Press Ctrl+C to stop.',flush=True)
    app.run(host=choices[0],port=5050,debug=False)
