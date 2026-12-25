/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, float, floor, mix, vec2, mul, vec4, dot, If, abs, pow, max, sub, add, vec3, min, clamp, div, sin, select, Loop, length, smoothstep } from 'three/tsl';
import { h2, vn } from './szum.js';
import { hgt } from './teren.js';


export const usL = /*@__PURE__*/ Fn( ( [ x, s ] ) => {

	const i = float( floor( x ) ).toVar(), f = float( x.sub( i ) ).toVar();

	return mix( h2( vec2( i, s ) ), h2( vec2( i.add( 1. ), s ) ), f ).sub( .5 );

}, { x: 'float', s: 'float', return: 'float' } );

export const usF = /*@__PURE__*/ Fn( ( [ u, s ] ) => {

	return mul( 165., usL( u.div( 430. ), s ) ).add( mul( 52., usL( u.div( 118. ), s.add( 1. ) ) ) ).add( mul( 9., usL( u.div( 27. ), s.add( 2. ) ) ) ).add( mul( 1.6, usL( u.div( 6.5 ), s.add( 3. ) ) ) );

}, { u: 'float', s: 'float', return: 'float' } );

/* najblizszy uskok: odleglosc od linii (+ strona podniesiona), zrzut, ziarno, polozenie wzdluz linii */

export const usQ = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const o = vec4( 1e3, 0., 0., 0. ).toVar();
	const d = vec2( 0. ).toVar();
	const a = float( 0. ).toVar(), b = float( 0. ).toVar(), f = float( 0. ).toVar();
	d.assign( p.sub( vec2( 16500., - 5000. ) ) );
	a.assign( dot( d, vec2( 0.978148, - 0.207912 ) ) );
	b.assign( dot( d, vec2( 0.207912, 0.978148 ) ) );

	If( abs( a ).lessThan( 5200. ).and( abs( b ).lessThan( 230. ) ), () => {

		f.assign( b.sub( usF( a, 3. ) ) );

		If( abs( f ).lessThan( abs( o.x ) ), () => {

			o.assign( vec4( f, mul( 46., pow( max( sub( 1., a.mul( a ).div( 27040000. ) ), 0. ), 1.2 ) ), 3., a ) );

		} );

	} );

	d.assign( p.sub( vec2( 17900., - 5640. ) ) );
	a.assign( dot( d, vec2( 0.987688, - 0.156434 ) ) );
	b.assign( dot( d, vec2( 0.156434, 0.987688 ) ) );

	If( abs( a ).lessThan( 1700. ).and( abs( b ).lessThan( 230. ) ), () => {

		f.assign( b.sub( usF( a, 11. ) ) );

		If( abs( f ).lessThan( abs( o.x ) ), () => {

			o.assign( vec4( f, mul( 13., pow( max( sub( 1., a.mul( a ).div( 2890000. ) ), 0. ), 1.2 ) ), 11., a ) );

		} );

	} );

	d.assign( p.sub( vec2( 14900., - 4250. ) ) );
	a.assign( dot( d, vec2( 0.965926, - 0.258819 ) ) );
	b.assign( dot( d, vec2( 0.258819, 0.965926 ) ) );

	If( abs( a ).lessThan( 2100. ).and( abs( b ).lessThan( 230. ) ), () => {

		f.assign( b.sub( usF( a, 23. ) ) );

		If( abs( f ).lessThan( abs( o.x ) ), () => {

			o.assign( vec4( f, mul( 17., pow( max( sub( 1., a.mul( a ).div( 4410000. ) ), 0. ), 1.2 ) ), 23., a ) );

		} );

	} );

	d.assign( p.sub( vec2( 700., 21300. ) ) );
	a.assign( dot( d, vec2( 0.438371, 0.898794 ) ) );
	b.assign( dot( d, vec2( - 0.898794, 0.438371 ) ) );

	If( abs( a ).lessThan( 4300. ).and( abs( b ).lessThan( 230. ) ), () => {

		f.assign( b.sub( usF( a, 37. ) ) );

		If( abs( f ).lessThan( abs( o.x ) ), () => {

			o.assign( vec4( f, mul( 24., pow( max( sub( 1., a.mul( a ).div( 18490000. ) ), 0. ), 1.2 ) ), 37., a ) );

		} );

	} );

	d.assign( p.sub( vec2( 13000., - 16700. ) ) );
	a.assign( dot( d, vec2( 0.994881, 0.101056 ) ) );
	b.assign( dot( d, vec2( - 0.101056, 0.994881 ) ) );

	If( abs( a ).lessThan( 5600. ).and( abs( b ).lessThan( 230. ) ), () => {

		f.assign( b.sub( usF( a, 41. ) ) );

		If( abs( f ).lessThan( abs( o.x ) ), () => {

			o.assign( vec4( f, mul( 30., pow( max( sub( 1., a.mul( a ).div( 31360000. ) ), 0. ), 0.6 ) ), 41., a ) );

		} );

	} );

	d.assign( p.sub( vec2( - 13458.2, - 1552.2 ) ) );
	a.assign( dot( d, vec2( 0.99185, 0.127411 ) ) );
	b.assign( dot( d, vec2( - 0.127411, 0.99185 ) ) );

	If( abs( a ).lessThan( 190. ).and( abs( b ).lessThan( 230. ) ), () => {

		f.assign( b.sub( usF( a, 53. ) ) );

		If( abs( f ).lessThan( abs( o.x ) ), () => {

			o.assign( vec4( f, mul( 104., pow( max( sub( 1., a.mul( a ).div( 36100. ) ), 0. ), 0.42 ) ), 53., a ) );

		} );

	} );

	return o;

}, { p: 'vec2', return: 'vec4' } );

export const usV = /*@__PURE__*/ Fn( ( [ s ] ) => {

	const o = vec2( 0.207912, 0.978148 ).toVar();

	If( abs( s.sub( 11. ) ).lessThan( .5 ), () => {

		o.assign( vec2( 0.156434, 0.987688 ) );

	} );

	If( abs( s.sub( 23. ) ).lessThan( .5 ), () => {

		o.assign( vec2( 0.258819, 0.965926 ) );

	} );

	If( abs( s.sub( 37. ) ).lessThan( .5 ), () => {

		o.assign( vec2( - 0.898794, 0.438371 ) );

	} );

	If( abs( s.sub( 41. ) ).lessThan( .5 ), () => {

		o.assign( vec2( - 0.101056, 0.994881 ) );

	} );

	If( abs( s.sub( 53. ) ).lessThan( .5 ), () => {

		o.assign( vec2( - 0.127411, 0.99185 ) );

	} );

	return o;

}, { s: 'float', return: 'vec2' } );

/* udzial usypiska w zrzucie, szerokosc sciany, szerokosc usypiska */

export const usT = /*@__PURE__*/ Fn( ( [ u ] ) => {

	const k = float( add( .30, mul( .32, vn( vec2( u.w.mul( .021 ).add( 3. ), u.z ) ) ) ) ).toVar();

	If( u.z.greaterThan( 50. ), () => {

		k.mulAssign( .35 );

	} );

	If( abs( u.z.sub( 41. ) ).lessThan( .5 ), () => {

		k.mulAssign( .35 );

	} );

	return vec3( k, mul( .10, u.y ).add( .4 ), k.mul( u.y ).div( .66 ) );

}, { u: 'vec4', return: 'vec3' } );

/* powierzchnia strony gornej i dolnej, przedluzona pod krawedz */

export const usB = /*@__PURE__*/ Fn( ( [ p, u ] ) => {

	const t = vec3( usT( u ) ).toVar();
	const n = vec2( usV( u.z ) ).toVar();

	return vec2( hgt( p.add( n.mul( max( sub( 45., u.x ), 0. ) ) ), 0. ), hgt( p.sub( n.mul( max( u.x.add( t.y ).add( t.z ).add( 30. ), 0. ) ) ), 0. ) );

}, { p: 'vec2', u: 'vec4', return: 'vec2' } );

export const usS = /*@__PURE__*/ Fn( ( [ p, u ] ) => {

	const e = float( min( u.y.div( 12. ), 1. ) ).toVar();
	const x = float( u.x.add( e.mul( mul( 4.2, vn( p.div( 9. ) ).sub( .5 ) ).add( mul( 1.6, vn( p.div( 2.6 ) ).sub( .5 ) ) ).add( mul( .5, vn( p.div( .7 ) ).sub( .5 ) ) ) ) ) ).toVar();
	const t = vec3( usT( u ) ).toVar();
	const c = float( clamp( x.negate().div( t.y ), 0., 1. ) ).toVar();
	const n = float( floor( add( 2.5, u.y.div( 14. ) ) ) ).toVar();
	c.addAssign( div( .13, n ).mul( sin( mul( 6.28318, c ).mul( n ) ) ) );

	return select( x.greaterThan( t.y.negate() ), sub( 1., sub( 1., t.x ).mul( c ) ), t.x.mul( pow( clamp( sub( 1., x.negate().sub( t.y ).div( max( t.z, .1 ) ) ), 0., 1. ), 1.25 ) ) );

}, { p: 'vec2', u: 'vec4', return: 'float' } );

/* skaly w przyboju pod klifem: komorki 24 m, wysokosc nad dnem */

export const skl = /*@__PURE__*/ Fn( ( [ p, u ] ) => {

	If( abs( u.z.sub( 41. ) ).greaterThan( .5 ).or( u.x.greaterThan( - 9. ) ).or( u.x.lessThan( - 98. ) ), () => {

		return 0.;

	} );

	const g = vec2( p.div( 24. ) ).toVar();
	const c = vec2( floor( g ) ).toVar();
	const o = float( 0. ).toVar();

	Loop( { start: 0, end: 3, name: 'j' }, ( { j } ) => {

		Loop( 3, ( { i } ) => {

			const e = vec2( c.add( vec2( float( i ).sub( 1. ), float( j ).sub( 1. ) ) ) ).toVar();
			const a = float( h2( e.add( 3. ) ) ).toVar(), b = float( h2( e.mul( 1.7 ).add( 11. ) ) ).toVar(), k = float( h2( e.mul( 2.3 ).add( 29. ) ) ).toVar();

			If( k.lessThan( .52 ), () => {

				const d = vec2( p.sub( e.add( .25 ).add( mul( .5, vec2( a, b ) ) ).mul( 24. ) ) ).toVar();
				const r = float( add( 3.2, mul( 8., k ) ).mul( add( 1., mul( .55, vn( p.div( 3.7 ).add( a.mul( 9. ) ) ).sub( .5 ) ) ).add( mul( .25, vn( p.div( 1.3 ) ).sub( .5 ) ) ) ) ).toVar();
				const x = float( length( d.mul( vec2( 1., 1.25 ) ) ).div( r ) ).toVar();

				If( x.lessThan( 1. ), () => {

					o.assign( max( o, add( 2.4, mul( 5.4, b ) ).mul( smoothstep( 1., .62, x ) ).mul( add( .38, mul( .62, sub( 1., abs( mul( 2., vn( p.div( 4.3 ).add( b.mul( 7. ) ) ) ).sub( 1. ) ) ) ) ).add( mul( .30, vn( p.div( 1.4 ) ) ) ).sub( mul( .10, x ) ) ) ) );

				} );

			} );

		} );

	} );

	return o.mul( smoothstep( - 9., - 17., u.x ) ).mul( smoothstep( - 98., - 84., u.x ) ).mul( smoothstep( 4., 16., u.y ) );

}, { p: 'vec2', u: 'vec4', return: 'float' } );

export const usH = /*@__PURE__*/ Fn( ( [ p, u, b0 ] ) => {

	const b = vec2( b0 ).toVar();
	b.y.addAssign( skl( p, u ) );
	const s = float( usS( p, u ) ).toVar();
	const k = float( smoothstep( .02, .10, s ).mul( smoothstep( .62, .40, s ) ).mul( min( u.y.div( 12. ), 1. ) ) ).toVar();

	return mix( b.y, b.x, s ).add( k.mul( vn( p.div( 3.1 ) ).sub( .5 ).mul( 1.1 ).add( vn( p.div( 1.1 ) ).sub( .5 ).mul( .45 ) ) ) );

}, { p: 'vec2', u: 'vec4', b0: 'vec2', return: 'float' } );

export const usI = /*@__PURE__*/ Fn( ( [ u ] ) => {

	return u.y.greaterThan( .3 ).and( u.x.lessThan( 47. ) ).and( u.x.greaterThan( - 100. ) );

}, { u: 'vec4', return: 'bool' } );

/* pagorki o miekkich grzbietach: bez skalnej rzezby i z rzadkimi glazami; omija skalna wyspe */

export const pgM = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return smoothstep( 1.02, .86, length( p.sub( vec2( - 100., 21700. ) ).div( vec2( 6300., 5600. ) ) ) ).mul( smoothstep( .95, 1.15, length( p.sub( vec2( 3950., 23500. ) ).div( vec2( 3300., 1650. ) ) ) ) );

}, { p: 'vec2', return: 'float' } );
