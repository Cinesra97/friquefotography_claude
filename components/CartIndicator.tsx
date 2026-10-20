import styles from './Header.module.css';

/**
 * Decorative reproduction of the Squarespace header cart.
 * The site has no store, so this is not interactive and is hidden from
 * assistive technology.
 */
export default function CartIndicator() {
  return (
    <span className={styles.cart} aria-hidden="true">
      <svg className={styles.cartIcon} viewBox="0 0 31 24" focusable="false">
        <circle strokeMiterlimit="10" cx="22.5" cy="21.5" r="1" />
        <circle strokeMiterlimit="10" cx="9.5" cy="21.5" r="1" />
        <path
          strokeMiterlimit="10"
          d="M0,1.5h5c0.6,0,1.1,0.4,1.1,1l1.7,13 c0.1,0.5,0.6,1,1.1,1h15c0.5,0,1.2-0.4,1.4-0.9l3.3-8.1c0.2-0.5-0.1-0.9-0.6-0.9H12"
        />
      </svg>
      <span className={styles.cartCount}>0</span>
    </span>
  );
}
