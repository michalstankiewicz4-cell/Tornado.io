/* TSL: przeniesione z wersji WebGL 2 */
import { vec2, Fn, If, dot, float, length, max, mul, floor, smoothstep, exp, pow, mix, add, sin } from 'three/tsl';
import { uGj, uTm } from '../dane.js';
import { vn } from './szum.js';


export const oGJ = vec2( 2400., 1700. );

/* najblizsze gorace zrodlo: odleglosc od srodka, miejsce w tablicy rzek (ujemne: brak) */

export const gtN = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = vec2( p.sub( oGJ ) ).toVar();
	const o = vec2( 99., - 1. ).toVar();

	If( dot( d, d ).greaterThan( 26000. ), () => {

		return o;

	} );

	const b = float( 26. ).toVar(), a = float( 0. ).toVar();
	a.assign( length( d.sub( vec2( 64., - 40. ) ) ) );

	If( a.sub( 5. ).lessThan( b ), () => {

		b.assign( a.sub( 5. ) );
		o.assign( vec2( a, 90640. ) );

	} );

	a.assign( length( d.sub( vec2( - 56., 40. ) ) ) );

	If( a.sub( 17. ).lessThan( b ), () => {

		b.assign( a.sub( 17. ) );
		o.assign( vec2( a, 90720. ) );

	} );

	a.assign( length( d.sub( vec2( - 36., - 58. ) ) ) );

	If( a.sub( 9. ).lessThan( b ), () => {

		b.assign( a.sub( 9. ) );
		o.assign( vec2( a, 90800. ) );

	} );

	a.assign( length( d.sub( vec2( 88., 42. ) ) ) );

	If( a.sub( 12. ).lessThan( b ), () => {

		b.assign( a.sub( 12. ) );
		o.assign( vec2( a, 90880. ) );

	} );

	a.assign( length( d.sub( vec2( 22., 82. ) ) ) );

	If( a.sub( 7. ).lessThan( b ), () => {

		b.assign( a.sub( 7. ) );
		o.assign( vec2( a, 90960. ) );

	} );

	a.assign( length( d.sub( vec2( - 104., - 18. ) ) ) );

	If( a.sub( 6. ).lessThan( b ), () => {

		b.assign( a.sub( 6. ) );
		o.assign( vec2( a, 91040. ) );

	} );

	return o;

}, { p: 'vec2', return: 'vec2' } );

/* tarasy martwicy krzemionkowej schodzace od brzegu zrodla */

export const gtT = /*@__PURE__*/ Fn( ( [ d, e, top, i ] ) => {

	const q = float( max( e, 0. ).div( 2.4 ).add( mul( 1.5, vn( d.mul( .16 ).add( i ) ).sub( .5 ) ) ).add( mul( .6, vn( d.mul( .55 ).add( i ) ).sub( .5 ) ) ) ).toVar();
	const f = float( q.sub( floor( q ) ) ).toVar();

	return top.sub( mul( .17, floor( q ).add( smoothstep( .70, 1., f ) ) ) ).add( mul( .07, smoothstep( .30, .68, f ) ).mul( smoothstep( .92, .68, f ) ) );

}, { d: 'vec2', e: 'float', top: 'float', i: 'float', return: 'float' } );

export const gtH = /*@__PURE__*/ Fn( ( [ p, z_immutable ] ) => {

	const z = float( z_immutable ).toVar();
	const d = vec2( p.sub( oGJ ) ).toVar();
	const D = float( dot( d, d ) ).toVar();

	If( D.greaterThan( 27200. ), () => {

		return z;

	} );

	const a = float( 0. ).toVar(), e = float( 0. ).toVar();
	a.assign( length( d.sub( vec2( 64., - 40. ) ) ) );
	e.assign( a.sub( 5.9 ) );

	If( e.lessThan( 15. ), () => {

		z.assign( max( z, gtT( d, e, 876.11, 0. ).sub( mul( .9, smoothstep( 7., 15., e ) ) ) ) );

	} );

	a.assign( length( d.sub( vec2( - 56., 40. ) ) ) );
	e.assign( a.sub( 19.1 ) );

	If( e.lessThan( 27. ), () => {

		z.assign( max( z, gtT( d, e, 875.45, 3. ).sub( mul( .9, smoothstep( 14.2, 27., e ) ) ) ) );

	} );

	a.assign( length( d.sub( vec2( - 36., - 58. ) ) ) );
	e.assign( a.sub( 10.3 ) );

	If( e.lessThan( 19. ), () => {

		z.assign( max( z, gtT( d, e, 873.2, 6. ).sub( mul( .9, smoothstep( 9.4, 19., e ) ) ) ) );

	} );

	a.assign( length( d.sub( vec2( 88., 42. ) ) ) );
	e.assign( a.sub( 13.6 ) );

	If( e.lessThan( 22. ), () => {

		z.assign( max( z, gtT( d, e, 877.84, 9. ).sub( mul( .9, smoothstep( 11.2, 22., e ) ) ) ) );

	} );

	a.assign( length( d.sub( vec2( 22., 82. ) ) ) );
	e.assign( a.sub( 8.1 ) );

	If( e.lessThan( 17. ), () => {

		z.assign( max( z, gtT( d, e, 878.14, 12. ).sub( mul( .9, smoothstep( 8.2, 17., e ) ) ) ) );

	} );

	a.assign( length( d.sub( vec2( - 104., - 18. ) ) ) );
	e.assign( a.sub( 7. ) );

	If( e.lessThan( 16. ), () => {

		z.assign( max( z, gtT( d, e, 872.47, 15. ).sub( mul( .9, smoothstep( 7.6, 16., e ) ) ) ) );

	} );

	const r_ = float( length( d ).add( mul( 2.4, vn( d.mul( .24 ) ).sub( .5 ) ) ).add( mul( .8, vn( d.mul( .9 ) ).sub( .5 ) ) ) ).toVar();
	const m = float( mul( 3.5, exp( pow( max( r_, 0. ).div( 9.5 ), 1.7 ).negate() ) ).add( mul( .95, exp( r_.negate().mul( r_ ).div( 620. ) ) ) ) ).toVar();
	const q = float( m.div( .21 ) ).toVar(), f = float( q.sub( floor( q ) ) ).toVar();
	m.assign( mix( m, mul( .21, floor( q ).add( smoothstep( .0, .42, f ) ) ), mul( .75, smoothstep( .15, .6, m ) ) ) );
	z.addAssign( m.add( mul( .22, vn( d.mul( 2.1 ) ).sub( .5 ) ).mul( smoothstep( .4, 1.8, m ) ) ) );

	return z.sub( mul( 3., smoothstep( 1.05, .55, length( d.add( mul( .35, vn( d.mul( 3. ) ).sub( .5 ) ) ) ) ) ) );

}, { p: 'vec2', z: 'float', return: 'float' } );

export const gtM = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return smoothstep( 168., 120., length( p.sub( oGJ ) ) );

}, { p: 'vec2', return: 'float' } );

/* sila wyrzutu w chwili tt: gejzer stozkowy (dlugi, pulsujacy) i basenowy (krotki, dwa pchniecia) */

export const gjA = /*@__PURE__*/ Fn( ( [ tt ] ) => {

	const x = float( tt.sub( uGj.x ) ).toVar();

	If( x.lessThan( 0. ).or( x.greaterThan( 75. ) ), () => {

		return 0.;

	} );

	return smoothstep( 0., 7., x ).mul( smoothstep( 75., 42., x ) ).mul( add( .70, mul( .24, vn( vec2( tt.mul( 1.15 ), 3. ) ) ) ).add( mul( .10, sin( tt.mul( 2.9 ) ) ) ) );

}, { tt: 'float', return: 'float' } );

export const gjB = /*@__PURE__*/ Fn( ( [ tt ] ) => {

	const x = float( tt.sub( uGj.y ) ).toVar();

	If( x.lessThan( 0. ).or( x.greaterThan( 2.1 ) ), () => {

		return 0.;

	} );

	return max( smoothstep( 0., .10, x ).mul( smoothstep( .75, .45, x ) ), mul( .68, smoothstep( .80, .95, x ) ).mul( smoothstep( 2.1, 1.3, x ) ) );

}, { tt: 'float', return: 'float' } );

/* kopula wody przed wyrzutem */

export const gjK = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const x = float( uTm.sub( uGj.y ) ).toVar();
	const d = vec2( p.sub( oGJ ).sub( vec2( 64., - 40. ) ) ).toVar();
	const q = float( dot( d, d ) ).toVar();

	If( q.greaterThan( 26. ), () => {

		return 0.;

	} );

	const w = float( mul( .05, sin( length( d ).mul( 3.2 ).sub( uTm.mul( 5. ) ) ) ).mul( smoothstep( 3., 14., x ) ).mul( smoothstep( 26., 14., x ) ) ).toVar();

	If( x.lessThan( - 1.4 ).or( x.greaterThan( .25 ) ), () => {

		return w.mul( smoothstep( 26., 8., q ) );

	} );

	return mul( 1.15, pow( smoothstep( - 1.4, .05, x ), 3. ) ).mul( exp( q.negate().div( 5.5 ) ) ).add( mul( .12, smoothstep( - 1.4, - .2, x ) ) ).mul( smoothstep( 26., 14., q ) );

}, { p: 'vec2', return: 'float' } );
