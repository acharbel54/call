# Asterisk Docker Container for Call Center Testing
FROM ubuntu:22.04

# Install dependencies
RUN apt-get update && apt-get install -y \
    asterisk \
    asterisk-modules \
    asterisk-config \
    && rm -rf /var/lib/apt/lists/*

# Copy configuration files
COPY asterisk-config/ /etc/asterisk/

# Create directories
RUN mkdir -p /var/log/asterisk \
    && mkdir -p /var/lib/asterisk \
    && mkdir -p /var/spool/asterisk \
    && chown -R asterisk:asterisk /var/log/asterisk \
    && chown -R asterisk:asterisk /var/lib/asterisk \
    && chown -R asterisk:asterisk /var/spool/asterisk

# Expose ports
EXPOSE 5038 5060/udp 10000-20000/udp

# Start Asterisk
CMD ["asterisk", "-f", "-vvv"]