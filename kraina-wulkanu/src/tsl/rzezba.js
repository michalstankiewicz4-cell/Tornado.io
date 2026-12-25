/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, float, floor, mix, vec2, mul, vec4, dot, If, abs, pow, max, sub, add, vec3, min, clamp, div, sin, select, smoothstep, length } from 'three/tsl';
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

	return o;

}, { s: 'float', return: 'vec2' } );

/* udzial usypiska w zrzucie, szerokosc sciany, szerokosc usypiska */

export const usT = /*@__PURE__*/ Fn( ( [ u ] ) => {

	const k = float( add( .30, mul( .32, vn( vec2( u.w.mul( .021 ).add( 3. ), u.z ) ) ) ) ).toVar();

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

export const usH = /*@__PURE__*/ Fn( ( [ p, u, b ] ) => {

	const s = float( usS( p, u ) ).toVar();
	const k = float( smoothstep( .02, .10, s ).mul( smoothstep( .62, .40, s ) ).mul( min( u.y.div( 12. ), 1. ) ) ).toVar();

	return mix( b.y, b.x, s ).add( k.mul( vn( p.div( 3.1 ) ).sub( .5 ).mul( 1.1 ).add( vn( p.div( 1.1 ) ).sub( .5 ).mul( .45 ) ) ) );

}, { p: 'vec2', u: 'vec4', b: 'vec2', return: 'float' } );

export const usI = /*@__PURE__*/ Fn( ( [ u ] ) => {

	return u.y.greaterThan( .3 ).and( u.x.lessThan( 47. ) ).and( u.x.greaterThan( - 100. ) );

}, { u: 'vec4', return: 'bool' } );

/* pagorki o miekkich grzbietach: bez skalnej rzezby i z rzadkimi glazami; omija skalna wyspe */

export const pgM = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return smoothstep( 1.02, .86, length( p.sub( vec2( - 100., 21700. ) ).div( vec2( 6300., 5600. ) ) ) ).mul( smoothstep( .95, 1.15, length( p.sub( vec2( 3950., 23500. ) ).div( vec2( 3300., 1650. ) ) ) ) );

}, { p: 'vec2', return: 'float' } );
