<?php
/**
 * Header template
 */
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo('charset'); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="South African short-term loans from R1,000 to R50,000. Fast approval, competitive rates, NCR registered and POPIA compliant.">
    <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
    <header>
        <div class="container">
            <a href="<?php echo home_url(); ?>" class="logo"><?php bloginfo('name'); ?></a>
            <nav>
                <?php
                wp_nav_menu(array(
                    'theme_location' => 'primary',
                    'container' => false,
                    'items_wrap' => '<ul id="%1$s">%3$s</ul>'
                ));
                ?>
                <ul>
                    <li><a href="/">Home</a></li>
                    <li><a href="/requirements">Requirements</a></li>
                    <li><a href="/how-it-works">How It Works</a></li>
                    <li><a href="/calculator">Calculator</a></li>
                    <li><a href="/compliance">Compliance</a></li>
                    <li><a href="/contact">Contact</a></li>
                </ul>
            </nav>
        </div>
    </header>