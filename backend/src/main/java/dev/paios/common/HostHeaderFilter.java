package dev.paios.common;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Binding to 127.0.0.1 does not stop DNS rebinding, where a website points its own
 * domain at this machine. Such requests carry the foreign domain in the Host header.
 */
@Component
class HostHeaderFilter extends OncePerRequestFilter {

    private final PaiosProperties properties;

    HostHeaderFilter(PaiosProperties properties) {
        this.properties = properties;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
            FilterChain chain) throws ServletException, IOException {
        if (!properties.allowedHosts().contains(request.getServerName())) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Host not allowed");
            return;
        }
        chain.doFilter(request, response);
    }
}
