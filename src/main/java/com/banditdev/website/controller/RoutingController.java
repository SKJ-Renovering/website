package com.banditdev.website.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class RoutingController {

    // Alle sider er den samme index.html, og router.js vælger siden ud fra stien.
    // En ny side skal derfor tilføjes både her og i router.js.
    @GetMapping({"/", "/projekter", "/dashboard", "/dashboard/oversigt", "/dashboard/arkiv", "/kontakt", "/faq", "/om-os", "/login"})
    public String page() {
        return "forward:/frontend/index.html";
    }
}
